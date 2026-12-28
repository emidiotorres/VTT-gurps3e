"use strict";
/* Dados PÚBLICOS do projeto Supabase (Project URL e Publishable key / anon key).
   Podem ficar no site: quem protege as fichas são as regras (RLS) da tabela.
   Nunca coloque aqui a chave secret / service_role. Vazio = nuvem desligada. */
const CLOUD_CFG = { url: 'https://nmftgwxdxsacnavxeybx.supabase.co', key: 'sb_publishable_0jnxsfcBmIsEY7WXgYxxog_izmN1620' };
const Cloud = (function () {
    if (!CLOUD_CFG.url || !CLOUD_CFG.key)
        return null;
    const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js';
    const LIB_SRI = 'sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7';
    const LINK_KEY = 'gurps3e.cloud.link';
    const TABLE = 'personagens';
    const REF = (CLOUD_CFG.url.match(/^https:\/\/([^.\/]+)\./) || [])[1] || '';
    const BACK = location.origin + location.pathname;
    let sb = null, loading = null, user = null, list = null, mode = 'login', msg = null;
    let busy = false, pushTimer = null, synced = null, offline = false, welcomed = false;
    /* "link": qual ficha da nuvem é a ficha aberta neste navegador */
    let link = null;
    try {
        link = JSON.parse(localStorage.getItem(LINK_KEY)) || null;
    }
    catch (e) {
        link = null;
    }
    let linkedObj = link ? characterState : null;
    const saveLink = () => { try {
        if (link)
            localStorage.setItem(LINK_KEY, JSON.stringify(link));
        else
            localStorage.removeItem(LINK_KEY);
    }
    catch (e) { } };
    const unlink = () => { link = null; linkedObj = null; clearTimeout(pushTimer); saveLink(); };
    const ms = t => t ? new Date(t).getTime() : 0;
    const when = t => { try {
        return new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    }
    catch (e) {
        return '';
    } };
    const hasSession = () => { try {
        return !!localStorage.getItem('sb-' + REF + '-auth-token');
    }
    catch (e) {
        return false;
    } };
    const dlg = $('cloudDialog');
    /* ---------- Biblioteca do Supabase: carregada só quando precisa ---------- */
    function load() {
        if (sb)
            return Promise.resolve(sb);
        if (loading)
            return loading;
        if (window.supabase && window.supabase.createClient) {
            criar();
            return Promise.resolve(sb);
        } // biblioteca já presente (testes)
        loading = new Promise((res, rej) => {
            const s = document.createElement('script');
            s.src = LIB;
            s.integrity = LIB_SRI;
            s.crossOrigin = 'anonymous';
            s.onload = () => {
                try {
                    criar();
                    res(sb);
                }
                catch (e) {
                    loading = null;
                    rej(e);
                }
            };
            s.onerror = () => { loading = null; s.remove(); offline = true; paint(); rej(new Error('offline')); };
            document.head.appendChild(s);
        });
        return loading;
    }
    function criar() {
        sb = window.supabase.createClient(CLOUD_CFG.url, CLOUD_CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } });
        sb.auth.onAuthStateChange((ev, session) => setTimeout(() => onAuth(ev, session), 0));
        offline = false;
    }
    /* Outras partes do app (campanha na nuvem, convite, mesa ao vivo) querem saber quando a conta muda */
    const ouvintes = [];
    const avisar = () => ouvintes.forEach(f => { try {
        f(user);
    }
    catch (e) {
        console.error(e);
    } });
    function onAuth(ev, session) {
        const before = user ? user.id : null;
        user = session ? session.user : null;
        if (ev === 'PASSWORD_RECOVERY') {
            mode = 'newpass';
            msg = { t: 'Escolha uma senha nova para a sua conta.' };
            open();
        }
        else if (session && !before && hp.get('type') === 'signup' && !welcomed) {
            welcomed = true;
            toast('E-mail confirmado. Você entrou na nuvem.');
        }
        if (/access_token=/.test(location.hash))
            history.replaceState(null, '', BACK + location.search);
        if (user && user.id !== before) {
            if (mode !== 'newpass')
                mode = 'account';
            if (link && link.user !== user.id)
                unlink();
            refreshList().then(checkRemote);
        }
        if (!user) {
            list = null;
            if (mode === 'account')
                mode = 'login';
        }
        paint();
        if ((user ? user.id : null) !== before)
            avisar();
    }
    /* ---------- Banco de dados ---------- */
    async function refreshList() {
        if (!user)
            return;
        const { data, error } = await sb.from(TABLE).select('id,nome,atualizado_em').order('atualizado_em', { ascending: false });
        if (error) {
            msg = { t: 'Não consegui ler suas fichas: ' + error.message, err: true };
            list = list || [];
        }
        else
            list = data;
        paint();
    }
    /* Ao entrar: a ficha aberta aqui mudou em outro aparelho? */
    async function checkRemote() {
        if (!user || !link || !list)
            return;
        const row = list.find(r => r.id === link.id);
        if (!row) {
            unlink();
            toast('A ficha ligada a este navegador não existe mais na nuvem. Ela continua salva aqui.');
            paint();
            return;
        }
        if (ms(row.atualizado_em) === ms(link.at)) {
            if (link.dirty)
                push();
            return;
        }
        if (link.dirty && !confirm(`"${row.nome || 'Personagem'}" foi alterada em outro aparelho (${when(row.atualizado_em)}), e também tem mudanças neste navegador.\n\nOK: trazer a versão da nuvem (as mudanças daqui serão perdidas).\nCancelar: manter a versão daqui e enviá-la para a nuvem.`)) {
            push(true);
            return;
        }
        openRow(row.id, true);
    }
    async function push(force) {
        if (!user || !link)
            return false;
        if (busy) {
            clearTimeout(pushTimer);
            pushTimer = setTimeout(push, 1500);
            return false;
        }
        if (characterState !== linkedObj) {
            unlink();
            paint();
            return false;
        }
        busy = true;
        paintStatus();
        const sent = JSON.stringify(characterState), at = new Date().toISOString();
        let q = sb.from(TABLE).update({ nome: characterState.meta.nome || '', dados: JSON.parse(sent), atualizado_em: at }).eq('id', link.id);
        if (!force)
            q = q.eq('atualizado_em', link.at);
        const { data, error } = await q.select('id,nome,atualizado_em');
        busy = false;
        if (error) {
            paintStatus();
            toast('Não consegui enviar para a nuvem agora. A ficha está salva neste navegador; tento de novo na próxima mudança.');
            return false;
        }
        if (!data || !data.length) {
            await refreshList();
            return conflict();
        }
        synced = sent;
        link.at = data[0].atualizado_em;
        link.dirty = JSON.stringify(characterState) !== sent;
        saveLink();
        if (list) {
            const i = list.findIndex(r => r.id === link.id);
            if (i >= 0)
                list[i] = data[0];
            list.sort((a, b) => ms(b.atualizado_em) - ms(a.atualizado_em));
        }
        if (link.dirty) {
            clearTimeout(pushTimer);
            pushTimer = setTimeout(push, 2500);
        }
        paint();
        return true;
    }
    /* A ficha da nuvem mudou (ou foi apagada) desde a última vez que este navegador salvou */
    async function conflict() {
        const row = list && link ? list.find(r => r.id === link.id) : null;
        if (!row) {
            unlink();
            paint();
            toast('Essa ficha foi apagada da nuvem em outro aparelho. Use "Salvar na nuvem" para guardá-la de novo.');
            return false;
        }
        if (confirm(`"${row.nome || 'Personagem'}" foi alterada em outro aparelho (${when(row.atualizado_em)}).\n\nOK: substituir a da nuvem pela versão deste navegador.\nCancelar: trazer a versão da nuvem para cá.`))
            return push(true);
        await openRow(row.id, true);
        return false;
    }
    async function saveCurrent() {
        if (!user) {
            mode = 'login';
            msg = { t: 'Entre (ou crie uma conta) para guardar a ficha na nuvem.' };
            open();
            return;
        }
        if (link && characterState === linkedObj) {
            if (await push())
                toast('Ficha salva na nuvem.');
            return link && link.id;
        }
        busy = true;
        paintStatus();
        const at = new Date().toISOString();
        const { data, error } = await sb.from(TABLE).insert({ nome: characterState.meta.nome || '', dados: characterState, atualizado_em: at }).select('id,nome,atualizado_em').single();
        busy = false;
        if (error) {
            paintStatus();
            toast('Não consegui salvar na nuvem: ' + error.message);
            return;
        }
        link = { id: data.id, at: data.atualizado_em, user: user.id, dirty: false };
        linkedObj = characterState;
        saveLink();
        synced = JSON.stringify(characterState);
        if (list)
            list.unshift(data);
        toast(`${characterState.meta.nome || 'Ficha'} salva na nuvem. As próximas mudanças vão sozinhas.`);
        paint();
        return data.id;
    }
    async function openRow(id, silent) {
        if (!silent) {
            const unsaved = (link && link.dirty && characterState === linkedObj) || (!link && (characterState.meta.nome || '').trim());
            if (unsaved && !confirm(`A ficha aberta agora${characterState.meta.nome ? ' (' + characterState.meta.nome + ')' : ''} tem coisas que não estão na nuvem e será substituída neste navegador.\nUse "Salvar na nuvem" ou "Exportar JSON" antes se quiser guardá-la.\n\nAbrir mesmo assim?`))
                return;
        }
        const { data, error } = await sb.from(TABLE).select('id,nome,atualizado_em,dados').eq('id', id).single();
        if (error || !data || !data.dados || !data.dados.attrs || !data.dados.meta) {
            toast('Não consegui abrir essa ficha da nuvem.');
            return;
        }
        clearTimeout(pushTimer);
        characterState = migrate(data.dados);
        linkedObj = characterState;
        link = { id: data.id, at: data.atualizado_em, user: user.id, dirty: false };
        saveLink();
        renderStatic();
        updateCharacterSheet();
        baseSave(false);
        synced = JSON.stringify(characterState);
        if (dlg.open)
            dlg.close();
        const fb = document.querySelector('[data-view-btn="ficha"]');
        if (fb && document.body.dataset.view !== 'ficha')
            fb.click();
        toast(silent ? `${characterState.meta.nome || 'Ficha'} atualizada com a versão da nuvem.` : `${characterState.meta.nome || 'Ficha'} aberta da nuvem.`);
        paint();
    }
    async function removeRow(id) {
        const row = list.find(r => r.id === id);
        if (!row)
            return;
        if (!confirm(`Apagar "${row.nome || 'Personagem'}" da nuvem? Isso não pode ser desfeito.\n(Se ela estiver aberta neste navegador, a cópia daqui continua.)`))
            return;
        const { error } = await sb.from(TABLE).delete().eq('id', id);
        if (error) {
            toast('Não consegui apagar: ' + error.message);
            return;
        }
        if (link && link.id === id)
            unlink();
        list = list.filter(r => r.id !== id);
        toast('Ficha apagada da nuvem.');
        paint();
    }
    /* ---------- Login ---------- */
    const ERR = m => /invalid login/i.test(m) ? 'E-mail ou senha incorretos.'
        : /not confirmed/i.test(m) ? 'Falta confirmar o e-mail: abra a mensagem que enviamos e clique no link.'
            : /at least|should be|weak/i.test(m) ? 'A senha precisa ter pelo menos 6 caracteres.'
                : /not authorized/i.test(m) ? 'O servidor não conseguiu mandar o e-mail de confirmação para esse endereço. Avise o Mestre: é um ajuste no Supabase dele.'
                    : /rate limit|too many|security purposes/i.test(m) ? 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.'
                        : /fetch|network/i.test(m) ? 'Sem conexão com a nuvem. Verifique a internet.'
                            : m;
    async function submit(form) {
        const f = new FormData(form), email = String(f.get('email') || '').trim(), pass = String(f.get('senha') || '');
        const btn = form.querySelector('[type=submit]');
        if (btn)
            btn.disabled = true;
        try {
            await load();
            let r;
            if (mode === 'login')
                r = await sb.auth.signInWithPassword({ email, password: pass });
            else if (mode === 'signup') {
                if (pass !== String(f.get('senha2') || '')) {
                    msg = { t: 'As duas senhas não são iguais.', err: true };
                    return;
                }
                if (typeof Usuarios !== 'undefined' && Usuarios)
                    Usuarios.desejar(String(f.get('usuario') || '')); // vira o nome da conta assim que ela entrar
                r = await sb.auth.signUp({ email, password: pass, options: { emailRedirectTo: BACK } });
                if (!r.error && !r.data.session) {
                    mode = 'login';
                    msg = { t: `Pronto! Enviamos um e-mail para ${email}. Abra a mensagem e clique no link para confirmar; depois é só entrar aqui.${typeof Nuvem !== 'undefined' && Nuvem && Nuvem.convitePendente ? ' Se o convite não aparecer sozinho, abra de novo o link que o Mestre mandou.' : ''}` };
                    return;
                }
            }
            else if (mode === 'reset') {
                r = await sb.auth.resetPasswordForEmail(email, { redirectTo: BACK });
                if (!r.error) {
                    mode = 'login';
                    msg = { t: `Se existir uma conta com ${email}, chegou um e-mail com o link para criar uma senha nova.` };
                    return;
                }
            }
            else if (mode === 'newpass') {
                if (pass !== String(f.get('senha2') || '')) {
                    msg = { t: 'As duas senhas não são iguais.', err: true };
                    return;
                }
                r = await sb.auth.updateUser({ password: pass });
                if (!r.error) {
                    mode = 'account';
                    msg = { t: 'Senha trocada.' };
                    return;
                }
            }
            if (r && r.error)
                msg = { t: ERR(r.error.message), err: true };
            else
                msg = null;
        }
        catch (e) {
            msg = { t: 'Sem conexão com a nuvem. Verifique a internet e tente de novo.', err: true };
        }
        finally {
            if (btn)
                btn.disabled = false;
            paint();
        }
    }
    async function signOut() {
        if (link && link.dirty && characterState === linkedObj)
            await push();
        await sb.auth.signOut();
        mode = 'login';
        msg = { t: 'Você saiu. A ficha aberta continua salva neste navegador.' };
        paint();
    }
    /* ---------- Interface ---------- */
    function statusText() {
        if (!user)
            return '☁ Salvar na Nuvem';
        if (busy)
            return '☁ Enviando…';
        if (link && characterState === linkedObj)
            return link.dirty ? '☁ Salvar na Nuvem •' : '☁ Salvo na Nuvem';
        return '☁ Salvar na Nuvem';
    }
    function paintStatus() {
        const b = $('btnCloud');
        if (b) {
            b.textContent = statusText();
            b.title = user ? 'Conta: ' + (user.email || '') : 'Guardar esta ficha na sua conta, para abrir em qualquer aparelho';
        }
        const a = $('cloudBtn');
        if (a) {
            a.textContent = user ? '☁ Nuvem' : '☁ Entrar';
            a.title = user ? 'Suas fichas na nuvem (' + (user.email || '') + ')' : 'Entrar para salvar fichas na nuvem';
        }
    }
    const msgHtml = () => msg ? `<p class="cl-msg${msg.err ? ' err' : ''}" role="status">${esc(msg.t)}</p>` : '';
    function body() {
        if (offline && !sb)
            return `<p class="cl-msg err">Sem conexão com a nuvem agora. O app continua funcionando e salvando neste navegador.</p><div class="cl-row"><button type="button" class="btn primary" data-cl="retry">Tentar de novo</button></div>`;
        if (mode === 'newpass')
            return `${msgHtml()}<form data-clform><label>Senha nova<input name="senha" type="password" autocomplete="new-password" minlength="6" required></label><label>Repita a senha<input name="senha2" type="password" autocomplete="new-password" minlength="6" required></label><div class="cl-row"><button class="btn primary" type="submit">Salvar senha</button></div></form>`;
        if (user) {
            const cur = link && characterState === linkedObj ? link.id : null;
            const rows = list === null ? '<p class="hint">Carregando suas fichas…</p>'
                : list.length ? `<ul class="cl-list">${list.map(r => `<li class="${r.id === cur ? 'on' : ''}"><span class="cl-nm"><b>${esc(r.nome || 'Personagem sem nome')}</b><small>${r.id === cur ? 'aberta agora · ' : ''}salva ${esc(when(r.atualizado_em))}</small></span>${r.id === cur ? '' : `<button type="button" class="btn" data-cl="open" data-id="${esc(r.id)}">Abrir</button>`}<button type="button" class="btn ghost" data-cl="del" data-id="${esc(r.id)}" aria-label="Apagar ${esc(r.nome || 'ficha')} da nuvem">Apagar</button></li>`).join('')}</ul>`
                    : '<p class="hint">Nenhuma ficha na nuvem ainda.</p>';
            return `${msgHtml()}<p class="hint" style="margin:0">Conectado como <b>${esc(user.email || '')}</b>. A ficha ligada à nuvem é enviada sozinha a cada mudança.</p>
        ${typeof Usuarios !== 'undefined' && Usuarios ? Usuarios.contaHtml() : ''}
        <div class="cl-row"><button type="button" class="btn primary" data-cl="save">${cur ? '☁ Enviar agora' : '☁ Salvar a ficha aberta na nuvem'}</button></div>
        <h3 style="margin:6px 0 0;font-family:var(--title);color:var(--accent);font-size:16px">Suas fichas</h3>${rows}
        <div class="cl-row" style="justify-content:space-between"><button type="button" class="cl-link" data-cl="mode" data-m="newpass">Trocar senha</button><button type="button" class="btn ghost" data-cl="out">Sair da conta</button></div>`;
        }
        const email = '<label>E-mail<input name="email" type="email" autocomplete="email" required></label>';
        if (mode === 'signup')
            return `${msgHtml()}<form data-clform>${email}<label>Nome de usuário<input name="usuario" autocomplete="nickname" autocapitalize="none" spellcheck="false" maxlength="20" pattern="[A-Za-z][A-Za-z0-9_]{2,19}" title="De 3 a 20 letras sem acento, números ou _, começando por letra" placeholder="ex.: bran_ruivo" required><small>O Mestre usa este nome para chamar você.</small></label><label>Senha (mínimo 6 caracteres)<input name="senha" type="password" autocomplete="new-password" minlength="6" required></label><label>Repita a senha<input name="senha2" type="password" autocomplete="new-password" minlength="6" required></label><div class="cl-row"><button class="btn primary" type="submit">Criar conta</button><button type="button" class="cl-link" data-cl="mode" data-m="login">Já tenho conta</button></div></form>`;
        if (mode === 'reset')
            return `${msgHtml()}<form data-clform>${email}<div class="cl-row"><button class="btn primary" type="submit">Enviar link para nova senha</button><button type="button" class="cl-link" data-cl="mode" data-m="login">Voltar</button></div></form>`;
        return `${msgHtml()}<p class="hint" style="margin:0">Entre para guardar suas fichas na nuvem e abri-las em qualquer aparelho. Sem entrar, tudo continua funcionando, salvando só neste navegador.</p>
      <form data-clform>${email}<label>Senha<input name="senha" type="password" autocomplete="current-password" required></label><div class="cl-row"><button class="btn primary" type="submit">Entrar</button><button type="button" class="cl-link" data-cl="mode" data-m="signup">Criar conta</button><button type="button" class="cl-link" data-cl="mode" data-m="reset">Esqueci a senha</button></div></form>`;
    }
    function paint() {
        paintStatus();
        if (!dlg.open)
            return;
        const title = user && mode !== 'newpass' ? '☁ Fichas na nuvem' : mode === 'signup' ? '☁ Criar conta' : mode === 'reset' ? '☁ Esqueci a senha' : mode === 'newpass' ? '☁ Senha nova' : '☁ Entrar na nuvem';
        const keep = {};
        dlg.querySelectorAll('input[name]').forEach(i => { keep[i.name] = i.value; });
        dlg.innerHTML = `<div class="dlg-head"><h2>${title}</h2><button type="button" class="x" data-cl="close" aria-label="Fechar">×</button></div><div class="cl-body">${body()}</div>`;
        dlg.querySelectorAll('input[name]').forEach(i => { if (keep[i.name])
            i.value = keep[i.name]; });
    }
    function open(m) {
        if (typeof m === 'string' && !user) {
            mode = m;
            msg = null;
        }
        if (!dlg.open) {
            if (dlg.showModal)
                dlg.showModal();
            else
                dlg.setAttribute('open', '');
        }
        paint();
        if (!sb)
            load().then(paint, paint);
        else if (user)
            refreshList();
        const first = dlg.querySelector('input');
        if (first)
            first.focus();
    }
    dlg.addEventListener('submit', e => { const f = e.target.closest('[data-clform]'); if (!f)
        return; e.preventDefault(); submit(f); });
    dlg.addEventListener('click', e => {
        if (e.target === dlg) {
            dlg.close();
            return;
        }
        const b = e.target.closest('[data-cl]');
        if (!b)
            return;
        const a = b.dataset.cl;
        if (a === 'close') {
            dlg.close();
            return;
        }
        if (a === 'mode') {
            mode = b.dataset.m;
            msg = null;
            paint();
            const i = dlg.querySelector('input');
            if (i)
                i.focus();
            return;
        }
        if (a === 'retry') {
            offline = false;
            paint();
            load().then(paint, paint);
            return;
        }
        if (a === 'save') {
            saveCurrent();
            return;
        }
        if (a === 'open') {
            openRow(b.dataset.id);
            return;
        }
        if (a === 'del') {
            removeRow(b.dataset.id);
            return;
        }
        if (a === 'out') {
            signOut();
            return;
        }
    });
    dlg.addEventListener('close', () => { if (mode === 'newpass' && user)
        mode = 'account'; msg = null; });
    /* Botões: no topo (conta) e na barra da ficha, ao lado de "Salvar Local" */
    const top = document.createElement('button');
    top.type = 'button';
    top.className = 'btn';
    top.id = 'cloudBtn';
    const theme = document.querySelector('.appbar-inner .theme-pick');
    if (theme)
        theme.parentNode.insertBefore(top, theme);
    else
        document.querySelector('.appbar-inner').appendChild(top);
    top.addEventListener('click', () => { if (user)
        mode = 'account'; open(); });
    const sv = document.createElement('button');
    sv.type = 'button';
    sv.className = 'btn';
    sv.id = 'btnCloud';
    $('btnSave').insertAdjacentElement('afterend', sv);
    sv.addEventListener('click', () => { if (!user && !sb) {
        open();
        return;
    } saveCurrent(); });
    /* Toda gravação local de uma ficha ligada à nuvem agenda o envio */
    const baseSave = saveLocal;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    saveLocal = function (showToast) {
        const ok = baseSave(showToast);
        if (link) {
            if (characterState !== linkedObj)
                unlink(); /* ficha nova ou importada: não é mais a da nuvem */
            else if (JSON.stringify(characterState) !== synced) {
                if (!link.dirty) {
                    link.dirty = true;
                    saveLink();
                }
                if (user) {
                    clearTimeout(pushTimer);
                    pushTimer = setTimeout(push, 2500);
                }
            }
        }
        paintStatus();
        return ok;
    };
    window.addEventListener('online', () => { if (user && link && link.dirty)
        push(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && user && link && link.dirty && !busy) {
        clearTimeout(pushTimer);
        push();
    } });
    /* Volta de um link do e-mail (confirmação, senha nova ou link vencido) */
    const hp = new URLSearchParams(location.hash.slice(1));
    if (hp.get('error_description')) {
        toast(/expired|invalid/i.test(hp.get('error_description')) ? 'Esse link do e-mail venceu ou já foi usado. Peça outro.' : hp.get('error_description'));
        history.replaceState(null, '', BACK + location.search);
    }
    paintStatus();
    if (hasSession() || hp.get('access_token'))
        load().catch(() => { });
    async function fichas() { if (!user)
        return []; await refreshList(); return list || []; }
    const ligada = () => link && characterState === linkedObj ? link.id : null;
    /* a ficha aberta agora passa a ser o conteúdo de uma ficha que já existe na nuvem (ex.: JSON importado para a mesa) */
    function adotar(id) { link = { id, at: new Date().toISOString(), user: user.id, dirty: true }; linkedObj = characterState; saveLink(); return push(true); }
    function onUser(f) { ouvintes.push(f); }
    return { open, repintar: paint, saveCurrent, push, adotar, openRow, fichas, ligada, onUser, client: load, hasSession,
        get user() { return user; }, get link() { return link; } };
})();
