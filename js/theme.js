"use strict";
/* Tema visual e foto do personagem */
/* ==========================================================================
   TEMA VISUAL (grimório · pergaminho · pedra · neon · branco · preto)
   ========================================================================== */
const THEME_KEY = 'gurps3e.theme.v1';
const THEMES = { grimorio: 'Grimório sombrio', pergaminho: 'Pergaminho refinado', pedra: 'Pedra e aço', neon: 'Neon (cyberpunk)', branco: 'Branco e preto', preto: 'Preto e branco' };
function applyTheme(t) {
    if (!THEMES[t])
        t = 'grimorio';
    document.documentElement.dataset.theme = t;
    const sel = $('themeSel');
    if (sel)
        sel.value = t;
    try {
        localStorage.setItem(THEME_KEY, t);
    }
    catch (e) { }
}
(function () { let t = 'grimorio'; try {
    t = localStorage.getItem(THEME_KEY) || t;
}
catch (e) { } applyTheme(t); })();
$('themeSel').addEventListener('change', e => applyTheme(e.target.value));
/* ==========================================================================
   FOTO DO PERSONAGEM (guardada na ficha como imagem reduzida)
   ========================================================================== */
const initials = n => (String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?');
function portraitHtml(sheet, editable) {
    const m = (sheet && sheet.meta) || {}, foto = m.foto;
    const btns = editable ? `<div class="portrait-btns"><button type="button" data-photo="pick">${foto ? 'Trocar' : '📷 Adicionar foto'}</button>${foto ? '<button type="button" data-photo="del" aria-label="Remover foto">✕</button>' : ''}</div>` : '';
    return `<div class="portrait-inner">${foto ? `<img src="${esc(foto)}" alt="Retrato de ${esc(m.nome || 'personagem')}">` : `<div class="ph"><b>${esc(initials(m.nome))}</b>${editable ? 'Sem foto' : ''}</div>`}</div>${btns}`;
}
function updatePortrait() {
    const el = $('portrait');
    if (!el)
        return;
    el.innerHTML = portraitHtml(characterState, true);
    el.classList.toggle('empty', !characterState.meta.foto);
}
function shrinkImage(file, maxSide) {
    return new Promise((res, rej) => {
        const url = URL.createObjectURL(file), img = new Image();
        img.onload = () => {
            const k = Math.min(1, maxSide / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * k);
            c.height = Math.round(img.height * k);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            res(c.toDataURL('image/jpeg', 0.84));
        };
        img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('imagem')); };
        img.src = url;
    });
}
document.addEventListener('click', e => {
    const b = e.target.closest('[data-photo]');
    if (!b)
        return;
    if (b.dataset.photo === 'pick')
        $('photoInput').click();
    else if (b.dataset.photo === 'del') {
        if (!armed(b, 'Remover?'))
            return;
        delete characterState.meta.foto;
        updatePortrait();
        saveLocal(false);
    }
});
$('photoInput').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f)
        return;
    if (!/^image\//.test(f.type)) {
        toast('Escolha um arquivo de imagem (JPG, PNG ou WebP).');
        return;
    }
    try {
        characterState.meta.foto = await shrinkImage(f, 520);
        updatePortrait();
        if (saveLocal(false))
            toast('Foto adicionada. Ela também vai junto no Exportar JSON.');
    }
    catch (err) {
        toast('Não foi possível ler essa imagem.');
    }
});
const _renderStatic = renderStatic;
// @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
renderStatic = function () { _renderStatic(); updatePortrait(); };
$('nome').addEventListener('input', () => { if (!characterState.meta.foto)
    updatePortrait(); });
