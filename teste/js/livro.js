"use strict";
/* Livro da campanha: junta capítulos escritos pelo Mestre, resumos das sessões, linha do tempo e Biblioteca, e gera PDF (pela impressão), EPUB e DOCX.
   Duas versões: a do Mestre, com tudo, e a dos jogadores, sem o que está entre ||barras duplas||, sem notas e só com o que já foi revelado. */
const Livro = (function () {
    const EN = Entregas;
    if (!EN)
        return null;
    const PARTES = { sessoes: 'Resumos das sessões', linha: 'Linha do tempo', bib: 'Biblioteca do mundo', img: 'Imagens da Biblioteca' };
    function dados() { const P = masterProfile(); if (!P.livro || typeof P.livro !== 'object')
        P.livro = {}; const L = P.livro; if (!Array.isArray(L.capitulos))
        L.capitulos = []; if (!L.usa)
        L.usa = { sessoes: true, linha: true, bib: true, img: false }; if (L.titulo === undefined)
        L.titulo = P.name || ''; if (L.autor === undefined)
        L.autor = P.gm || ''; return L; }
    const titulo = () => dados().titulo.trim() || masterProfile().name || 'Livro da campanha';
    const limpo = (t, secreto) => { const p = String(t || '').split('||'); return (secreto ? p.join('') : p.filter((_, i) => i % 2 === 0).join('').replace(/[ \t]+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').replace(/ +([.,;:!?])/g, '$1')).replace(/\[\[([^\]|\n]+)(?:\|([^\]\n]*))?\]\]/g, (t, n, r) => (r || '').trim() || n.trim()).trim(); };
    const paras = (t) => t.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(x => ({ k: 'p', t: x }));
    function montar(secreto) {
        const L = dados(), P = masterProfile(), out = [], cap = (c) => { const p = paras(limpo(c.texto, secreto)); if (c.titulo.trim() || p.length)
            out.push({ k: 'h1', t: c.titulo.trim() || 'Sem título' }, ...p); };
        L.capitulos.filter(c => !c.fim).forEach(cap);
        if (L.usa.sessoes) {
            const S = [...(P.sessoes || [])].sort((a, b) => a.n - b.n).filter(s => (s.resumo || '').trim() || (secreto && (s.notas || '').trim()));
            if (S.length) {
                out.push({ k: 'h1', t: 'As sessões' });
                S.forEach(s => { const dt = typeof Calendario !== 'undefined' && Calendario && s.mundo ? Calendario.dataDe(s.mundo) : ''; out.push({ k: 'h2', t: `Sessão ${s.n}${s.titulo ? ': ' + s.titulo : ''}` }); if (dt)
                    out.push({ k: 'n', t: dt }); out.push(...paras(limpo(s.resumo, secreto))); if (secreto && (s.notas || '').trim())
                    out.push({ k: 'h3', t: 'Notas do Mestre' }, ...paras(limpo(s.notas, true))); });
            }
        }
        if (L.usa.linha && typeof Calendario !== 'undefined' && Calendario) {
            const E = Calendario.paraLivro(secreto);
            if (E.length) {
                out.push({ k: 'h1', t: 'Linha do tempo' });
                E.forEach(e => { out.push({ k: 'h3', t: `${e.data}: ${e.titulo || 'Sem título'}` }, ...paras(e.texto)); if (e.nota.trim())
                    out.push({ k: 'n', t: e.nota.trim() }); });
            }
        }
        if (L.usa.bib && typeof Biblioteca !== 'undefined' && Biblioteca) {
            let ult = '';
            Biblioteca.paraLivro(secreto).sort((a, b) => a.tn.localeCompare(b.tn) || a.nome.localeCompare(b.nome)).forEach(e => { if (e.tn !== ult) {
                ult = e.tn;
                out.push({ k: 'h1', t: e.tn });
            } out.push({ k: 'h2', t: e.nome }); if (L.usa.img && /^data:image\/(jpeg|png)/.test(e.img || ''))
                out.push({ k: 'img', t: e.img }); e.campos.forEach(c => out.push({ k: 'n', t: `${c[0]}: ${c[1]}` })); out.push(...paras(e.texto)); if (e.rel.length)
                out.push({ k: 'n', t: 'Ligações: ' + e.rel.join('; ') + '.' }); if (e.notas.trim())
                out.push({ k: 'h3', t: 'Notas do Mestre' }, ...paras(e.notas)); });
        }
        L.capitulos.filter(c => c.fim).forEach(cap);
        return out;
    }
    const html = (B) => B.map(b => b.k === 'img' ? `<img src="${esc(b.t)}" alt="">` : `<${b.k === 'n' ? 'p class="nota"' : b.k}>${esc(b.t).replace(/\n/g, '<br/>')}</${b.k === 'n' ? 'p' : b.k}>`).join('\n');
    const CSS = 'body{font-family:Georgia,"Times New Roman",serif;font-size:11.5pt;line-height:1.5;color:#1c1712}h1{font-size:22pt;font-weight:400;margin:0 0 12pt;page-break-before:always;break-before:page}h2{font-size:15pt;margin:18pt 0 4pt}h3{font-size:12pt;margin:12pt 0 2pt}h1,h2,h3{break-after:avoid;line-height:1.2}p{margin:0 0 8pt}.nota{color:#6b5a45;font-size:10pt;margin:0 0 4pt}img{max-width:100%;max-height:110mm;display:block;margin:6pt 0}.capa{height:90vh;display:flex;flex-direction:column;justify-content:center;text-align:center}.capa h1{font-size:34pt;break-before:auto;page-break-before:auto}';
    /* ---------- Arquivos: zip sem compressão, suficiente para EPUB e DOCX ---------- */
    const TAB = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++)
            c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
    } return t; })();
    const crc = (d) => { let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++)
        c = TAB[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    function zip(A, mime) {
        const E = new TextEncoder(), partes = [], central = [];
        let pos = 0;
        const cab = (sig, extra) => { const n = extra.reduce((s, [b]) => s + b, 4), v = new DataView(new ArrayBuffer(n)); v.setUint32(0, sig, true); let o = 4; extra.forEach(([b, x]) => { if (b === 2)
            v.setUint16(o, x, true);
        else
            v.setUint32(o, x, true); o += b; }); return new Uint8Array(v.buffer); };
        A.forEach(([nome, c]) => { const n = E.encode(nome), d = typeof c === 'string' ? E.encode(c) : c, k = crc(d), base = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x5C21], [4, k], [4, d.length], [4, d.length], [2, n.length], [2, 0]]; const h = cab(0x04034b50, base); partes.push(h, n, d); central.push(cab(0x02014b50, [[2, 20], ...base, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]), n); pos += h.length + n.length + d.length; });
        const tam = central.reduce((s, x) => s + x.length, 0);
        return new Blob([...partes, ...central, cab(0x06054b50, [[2, 0], [2, 0], [2, A.length], [2, A.length], [4, tam], [4, pos], [2, 0]])], { type: mime });
    }
    const bytes = (u) => Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0)), ext = (u) => u.startsWith('data:image/png') ? 'png' : 'jpg', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    const xml = (t) => esc(t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''));
    function epub(B, nome, autor) {
        const C = [];
        B.forEach(b => { if (b.k === 'h1' || !C.length)
            C.push({ t: b.k === 'h1' ? b.t : nome, b: [] }); C[C.length - 1].b.push(b); });
        const imgs = [];
        const corpo = b => b.k === 'img' ? (imgs.push(b.t), `<p><img src="img${imgs.length}.${ext(b.t)}" alt=""/></p>`) : `<${b.k === 'n' ? 'p class="nota"' : b.k}>${xml(b.t).replace(/\n/g, '<br/>')}</${b.k === 'n' ? 'p' : b.k}>`, pag = (t, c) => `${X}<!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="pt-BR" lang="pt-BR"><head><title>${xml(t)}</title><link rel="stylesheet" type="text/css" href="estilo.css"/></head><body>${c}</body></html>`;
        const caps = C.map((c, i) => [`OEBPS/cap${i + 1}.xhtml`, pag(c.t, c.b.map(corpo).join('\n'))]), id = 'urn:uuid:' + crypto.randomUUID();
        return zip([['mimetype', 'application/epub+zip'], ['META-INF/container.xml', `${X}<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/livro.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`],
            ['OEBPS/livro.opf', `${X}<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${id}</dc:identifier><dc:title>${xml(nome)}</dc:title><dc:language>pt-BR</dc:language>${autor ? `<dc:creator>${xml(autor)}</dc:creator>` : ''}<meta property="dcterms:modified">${new Date().toISOString().slice(0, 19)}Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="estilo.css" media-type="text/css"/><item id="capa" href="capa.xhtml" media-type="application/xhtml+xml"/>${C.map((c, i) => `<item id="c${i + 1}" href="cap${i + 1}.xhtml" media-type="application/xhtml+xml"/>`).join('')}${imgs.map((u, i) => `<item id="i${i + 1}" href="img${i + 1}.${ext(u)}" media-type="image/${ext(u) === 'png' ? 'png' : 'jpeg'}"/>`).join('')}</manifest><spine><itemref idref="capa"/><itemref idref="nav"/>${C.map((c, i) => `<itemref idref="c${i + 1}"/>`).join('')}</spine></package>`],
            ['OEBPS/nav.xhtml', pag('Sumário', `<nav epub:type="toc"><h1>Sumário</h1><ol>${C.map((c, i) => `<li><a href="cap${i + 1}.xhtml">${xml(c.t)}</a></li>`).join('')}</ol></nav>`)], ['OEBPS/capa.xhtml', pag(nome, `<h1>${xml(nome)}</h1>${autor ? `<p>${xml(autor)}</p>` : ''}`)], ['OEBPS/estilo.css', 'body{line-height:1.5}h1{font-weight:normal}.nota{font-size:.9em;opacity:.75}img{max-width:100%}'], ...caps, ...imgs.map((u, i) => [`OEBPS/img${i + 1}.${ext(u)}`, bytes(u)])], 'application/epub+zip');
    }
    const medir = (u) => new Promise(ok => { const i = new Image(); i.onload = () => ok([i.width, i.height]); i.onerror = () => ok([400, 300]); i.src = u; });
    async function docx(B, nome, autor) {
        const imgs = [], run = t => t.split('\n').map((l, i) => `${i ? '<w:r><w:br/></w:r>' : ''}<w:r><w:t xml:space="preserve">${xml(l)}</w:t></w:r>`).join(''), p = (est, t) => `<w:p>${est ? `<w:pPr><w:pStyle w:val="${est}"/></w:pPr>` : ''}${run(t)}</w:p>`, EST = { h1: 'Heading1', h2: 'Heading2', h3: 'Heading3', p: '', n: 'Nota' };
        let c = p('Title', nome) + (autor ? p('Nota', autor) : '');
        for (const b of B) {
            if (b.k !== 'img') {
                c += p(EST[b.k], b.t);
                continue;
            }
            const [w, h] = await medir(b.t), k = Math.min(1, 400 / w, 380 / h) * 9525, cx = Math.round(w * k), cy = Math.round(h * k);
            imgs.push(b.t);
            const n = imgs.length;
            c += `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Imagem ${n}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="Imagem ${n}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="im${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
        }
        const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', tit = (id, n, sz, quebra = '') => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/>${quebra}<w:spacing w:before="240" w:after="100"/>${/^Heading/.test(id) ? `<w:outlineLvl w:val="${+id.slice(-1) - 1}"/>` : ''}</w:pPr><w:rPr>${sz < 30 ? '<w:b/>' : ''}<w:sz w:val="${sz}"/></w:rPr></w:style>`, R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', RP = 'http://schemas.openxmlformats.org/package/2006/relationships';
        return zip([['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`],
            ['_rels/.rels', `${X}<Relationships xmlns="${RP}"><Relationship Id="r1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`], ['word/_rels/document.xml.rels', `${X}<Relationships xmlns="${RP}"><Relationship Id="st" Type="${R}/styles" Target="styles.xml"/>${imgs.map((u, i) => `<Relationship Id="im${i + 1}" Type="${R}/image" Target="media/img${i + 1}.${ext(u)}"/>`).join('')}</Relationships>`],
            ['word/styles.xml', `${X}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/><w:sz w:val="23"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${tit('Title', 'Title', 60)}${tit('Heading1', 'heading 1', 40, '<w:pageBreakBefore/>')}${tit('Heading2', 'heading 2', 29)}${tit('Heading3', 'heading 3', 24)}<w:style w:type="paragraph" w:styleId="Nota"><w:name w:val="Nota"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/></w:pPr><w:rPr><w:color w:val="6B5A45"/><w:sz w:val="20"/></w:rPr></w:style></w:styles>`],
            ['word/document.xml', `${X}<w:document ${W} xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${c}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1400" w:right="1400" w:bottom="1400" w:left="1400" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>`], ...imgs.map((u, i) => [`word/media/img${i + 1}.${ext(u)}`, bytes(u)])], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    }
    function baixar(b, e) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (norm(titulo()).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'livro') + (versao === 'mestre' ? '-mestre' : '') + '.' + e; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
    function imprimir(B) { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.appendChild(f); const L = dados(); f.contentDocument.write(`<!DOCTYPE html><html lang="pt-BR"><head><title>${esc(titulo())}</title><style>@page{margin:20mm 18mm}${CSS}</style></head><body><div class="capa"><h1>${esc(titulo())}</h1>${L.autor ? `<p>${esc(L.autor)}</p>` : ''}</div>${html(B)}</body></html>`); f.contentDocument.close(); setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }, 350); }
    /* ---------- Revisão simples ---------- */
    function revisar() {
        const out = [];
        const ver = (onde, t) => { if (!t)
            return; if (t.split('||').length % 2 === 0)
            out.push(`${onde}: há uma barra dupla || sem par, e o resto do texto virou segredo.`); const r = /(^|[^\p{L}])(\p{L}{2,}) \2(?=[^\p{L}]|$)/iu.exec(t); if (r)
            out.push(`${onde}: palavra repetida, “${r[2]} ${r[2]}”.`); if (/[^\s] {2,}[^\s]/.test(t))
            out.push(`${onde}: espaço em dobro.`); if (/\s[,;.!?](\s|$)/.test(t))
            out.push(`${onde}: espaço antes da pontuação.`); };
        dados().capitulos.forEach(c => { const n = `Capítulo “${c.titulo || 'Sem título'}”`; ver(n, c.texto); if (!c.texto.trim())
            out.push(`${n}: está vazio.`); });
        if (dados().usa.sessoes)
            (masterProfile().sessoes || []).forEach(s => { ver(`Sessão ${s.n}`, s.resumo); if (s.status === 'encerrada' && !(s.resumo || '').trim())
                out.push(`Sessão ${s.n}: sem resumo.`); });
        return out;
    }
    /* ---------- Guia ---------- */
    let sel = null, versao = 'jogadores', revisao = null;
    const alvo = () => ({ pre: 'lvr', id: 'principal', nome: titulo(), dono: dados(), conteudo: () => ({ autor: dados().autor, blocos: montar(false).filter(b => b.k !== 'img') }), aviso: 'Vai a versão dos jogadores, sem segredos, sem notas e sem imagens. Os resumos das sessões entram se a parte estiver marcada. Depois de mudar o livro, mostre de novo para atualizar.' });
    const palavras = (B) => B.reduce((s, b) => b.k === 'img' ? s : s + (b.t.match(/[\p{L}\p{N}]+/gu) || []).length, 0);
    function secao() {
        const L = dados(), c = L.capitulos.find(x => x.id === sel), B = montar(versao === 'mestre'), n = palavras(B), op = (v, t) => `<button type="button" data-lv="versao" data-v="${v}" aria-selected="${versao === v}" aria-pressed="${versao === v}">${t}</button>`;
        return `<section class="block pf-sec lv-camp"><header><h2>Livro da campanha</h2></header><p class="hint">Junta os seus capítulos com o que já está na campanha. Baixe em EPUB ou Word, ou salve em PDF pela impressão.</p>
      <div class="lv-cols"><div class="mu-form"><div class="ho-dois"><label>Título<input data-lvf="titulo" value="${esc(L.titulo)}" maxlength="100"></label><label>Autor<input data-lvf="autor" value="${esc(L.autor)}" maxlength="80"></label></div>
        <h3>Meus capítulos</h3>${L.capitulos.length ? `<ol class="mu-lista">${L.capitulos.map((x, i) => `<li><span>${esc(x.titulo || 'Sem título')}${x.fim ? ' <small>no fim</small>' : ''}</span><button type="button" class="bi-mini" data-lv="sobe" data-id="${esc(x.id)}" ${i ? '' : 'disabled'} aria-label="Subir">↑</button><button type="button" class="btn ghost sm" data-lv="cap" data-id="${esc(x.id)}">${x.id === sel ? 'Fechar' : '✎ Editar'}</button></li>`).join('')}</ol>` : '<p class="hint">Nenhum capítulo escrito. O livro sai só com as partes da campanha.</p>'}
        <button type="button" class="btn sm" data-lv="novo">＋ Capítulo</button>
        ${c ? `<div class="mcard mu-form lv-ed"><label>Título do capítulo<input data-lvc="titulo" value="${esc(c.titulo)}" maxlength="120"></label><label>Texto<textarea data-lvc="texto" rows="14" maxlength="100000" spellcheck="true" lang="pt-BR">${esc(c.texto)}</textarea></label><p class="hint">Uma linha em branco separa os parágrafos. O trecho entre ||barras duplas|| só sai na versão do Mestre.</p><label class="ctl-ck"><input type="checkbox" data-lvc="fim" ${c.fim ? 'checked' : ''}> <span>Pôr no fim do livro</span></label><div class="cl-row"><button type="button" class="btn primary sm" data-lv="cap" data-id="${esc(c.id)}">✓ Pronto</button><button type="button" class="btn ghost sm" data-lv="apagar">Apagar</button></div></div>` : ''}
        <h3>Partes da campanha</h3>${Object.entries(PARTES).filter(([k]) => k !== 'linha' || !INATIVAS.includes('calendario')).map(([k, t]) => `<label class="ctl-ck"><input type="checkbox" data-lvu="${k}" ${L.usa[k] ? 'checked' : ''} ${k === 'img' && !L.usa.bib ? 'disabled' : ''}> <span>${t}</span></label>`).join('')}</div>
      <div class="mu-form"><div class="seg" role="group" aria-label="Versão">${op('jogadores', 'Dos jogadores')}${op('mestre', 'Do Mestre')}</div><p class="hint">${versao === 'mestre' ? 'Tem tudo: segredos, notas e o que não foi revelado.' : 'Sem segredos nem notas. A Biblioteca entra só com o que você já revelou.'} ${n.toLocaleString('pt-BR')} palavra${n === 1 ? '' : 's'}, cerca de ${Math.max(1, Math.round(n / 300))} página${Math.round(n / 300) > 1 ? 's' : ''}.</p>
        <div class="cl-row"><button type="button" class="btn primary" data-lv="pdf">🖨 Imprimir ou PDF</button><button type="button" class="btn" data-lv="epub">⬇ EPUB</button><button type="button" class="btn" data-lv="docx">⬇ Word</button></div><div class="cl-row"><button type="button" class="btn" data-lv="mostrar">👁 ${EN.revelada(L) ? 'Mostrado' : 'Mostrar aos jogadores'}</button><button type="button" class="btn ghost" data-lv="revisar">Revisar o texto</button></div>
        ${revisao ? `<div class="mcard">${revisao.length ? `<ul class="lv-rev">${revisao.slice(0, 40).map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : '<p>Nada a corrigir.</p>'}</div>` : ''}<div class="lv-pag" tabindex="0" aria-label="Prévia do livro">${B.length ? html(B.slice(0, 400)) : '<p class="nota">O livro ainda está vazio.</p>'}</div></div></div></section>`;
    }
    const pintar = () => { const p = document.querySelector('#sessionView .ctl-panel[data-panel="livro"]'); if (p && papel !== 'jogador' && sessionState.master.ctab === 'livro') {
        const r = p.querySelector('.lv-pag'), t = r ? r.scrollTop : 0;
        p.innerHTML = secao();
        const n = p.querySelector('.lv-pag');
        if (n)
            n.scrollTop = t;
    } };
    const _rs = renderSession;
    // @ts-expect-error A função original é trocada de propósito por uma versão ampliada.
    renderSession = function () { _rs(); pintar(); };
    document.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-lv]');
        if (!b)
            return;
        const a = b.dataset.lv, id = b.dataset.id;
        if (a === 'fechar') {
            J.fechar();
            return;
        }
        if (papel === 'jogador')
            return;
        const L = dados(), B = () => montar(versao === 'mestre');
        if (a === 'novo') {
            const c = { id: uid(), titulo: '', texto: '' };
            L.capitulos.push(c);
            sel = c.id;
            saveSession();
            pintar();
            const i = document.querySelector('[data-lvc="titulo"]');
            if (i)
                i.focus();
        }
        else if (a === 'cap') {
            sel = sel === id ? null : id;
            pintar();
        }
        else if (a === 'versao') {
            versao = b.dataset.v;
            pintar();
        }
        else if (a === 'sobe') {
            const i = L.capitulos.findIndex(c => c.id === id);
            if (i > 0) {
                L.capitulos.splice(i - 1, 0, L.capitulos.splice(i, 1)[0]);
                saveSession();
                pintar();
            }
        }
        else if (a === 'apagar') {
            if (!armed(b, 'Confirmar'))
                return;
            L.capitulos = L.capitulos.filter(c => c.id !== sel);
            sel = null;
            saveSession();
            pintar();
            toast('Foi para a lixeira.');
        }
        else if (a === 'revisar') {
            revisao = revisar();
            pintar();
        }
        else if (a === 'mostrar')
            EN.mostrar(alvo(), pintar);
        else {
            const x = B();
            if (!x.length) {
                toast('O livro ainda está vazio.');
                return;
            }
            if (a === 'pdf')
                imprimir(x);
            else if (a === 'epub')
                baixar(epub(x, titulo(), L.autor), 'epub');
            else if (a === 'docx') {
                b.disabled = true;
                try {
                    baixar(await docx(x, titulo(), L.autor), 'docx');
                }
                finally {
                    b.disabled = false;
                }
            }
        }
    });
    let tPrev = 0;
    function campo(ev) { const el = ev.target, d = el.dataset || {}; if (papel === 'jogador' || !(d.lvf || d.lvc || d.lvu))
        return; const L = dados(); if (d.lvu) {
        L.usa[d.lvu] = el.checked;
        saveSession();
        pintar();
        return;
    } const x = d.lvf ? L : L.capitulos.find(c => c.id === sel), k = d.lvf || d.lvc, v = el.type === 'checkbox' ? el.checked : el.value; if (!x || x[k] === v)
        return; x[k] = v; saveSession(); clearTimeout(tPrev); tPrev = setTimeout(() => { const p = document.querySelector('.lv-pag'); if (p)
        p.innerHTML = html(montar(versao === 'mestre').slice(0, 400)); }, 400); }
    document.addEventListener('input', campo);
    document.addEventListener('change', campo);
    /* ---------- Jogador ---------- */
    const J = EN.janela('livroDialog', 'Livro da campanha');
    let linha = null;
    EN.tipo('lvr', { n: 'Livro da campanha', i: '📖', vendo: () => J.aberta() ? linha : null, fechar: () => J.fechar(), ver: (c, l) => { linha = l.id; const B = (Array.isArray(c.blocos) ? c.blocos : []).filter(b => b && ['h1', 'h2', 'h3', 'p', 'n'].includes(b.k)).map(b => ({ k: b.k, t: String(b.t || '') })); J.abrir(`${EN.cab(esc(c.nome || 'Livro da campanha'), 'data-lv="fechar"')}<div class="cl-body"><div class="lv-pag solta">${c.autor ? `<p class="nota">${esc(c.autor)}</p>` : ''}${html(B)}</div></div>`); } });
    return { montar, epub, docx };
})();
