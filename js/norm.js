(function (root) {
  var MUN_GO = ['Anápolis', 'Caçu', 'Niquelândia', 'Inaciolândia', 'Luziânia'];
  var ONDE = { FED: 'Federal', INT: 'Internacional', GO: 'Goiás', RJ: 'Rio de Janeiro', AP: 'Amapá' };
  var ELOS = ['Captura', 'Aquicultura', 'Beneficiamento', 'Transporte', 'Comercialização'];

  function str(v) { return v == null ? '' : String(v).trim(); }

  function fromSerial(n) {
    var d = new Date(Date.UTC(1899, 11, 30) + n * 86400000);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  }

  function parseDate(v) {
    if (v == null || v === '') return null;
    if (v instanceof Date && !isNaN(v)) { var dd = new Date(v.getTime() + 6 * 3600000); return { y: dd.getFullYear(), m: dd.getMonth() + 1, d: dd.getDate(), p: 'dia' }; }
    if (typeof v === 'number') {
      if (v >= 1900 && v <= 2100) return { y: v, p: 'ano' };
      if (v > 2100 && v < 80000) { var s = fromSerial(v); s.p = 'dia'; return s; }
      return null;
    }
    var t = String(v);
    var m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return { y: +m[1], m: +m[2], d: +m[3], p: 'dia' };
    m = t.match(/\b(\d{1,2})\/(\d{1,2})\/((?:19|20)\d{2})\b/);
    if (m) return { y: +m[3], m: +m[2], d: +m[1], p: 'dia' };
    m = t.match(/\b((?:19|20)\d{2})\b/);
    if (m) return { y: +m[1], p: 'ano' };
    return null;
  }

  function yearFromNumero(v) {
    var t = str(v);
    var m = t.match(/\/((?:19|20)\d{2})\b/) || t.match(/\b((?:19|20)\d{2})\b/);
    return m ? { y: +m[1], p: 'ano', from: 'número' } : null;
  }

  function dateOf(r) {
    var now = new Date().getFullYear();
    var d = parseDate(r['Data de publicação']);
    if (d && (d.y < 1920 || d.y > now)) d = null;
    if (!d) d = yearFromNumero(r['Número/Ano']);
    if (d && (d.y < 1900 || d.y > now)) d = null;
    return d;
  }

  function situacao(r) {
    if (str(r['Motivo da retirada/inativação'])) return 'Retirada da matriz';
    var sj = str(r['Situação jurídica']), s = str(r['Situação']);
    var both = sj + ' | ' + s;
    if (/^revogad/i.test(sj) || /^revogad/i.test(s)) return 'Revogada';
    if (/não é norma|refer[eê]ncia (t[eé]cnica|cient[ií]fica)|orienta[cç][aã]o administrativa|documento institucional|evid[eê]ncia cient[ií]fica/i.test(both)) return 'Referência (não é norma)';
    if (/vigente com altera/i.test(sj) || (!sj && /vigente com altera/i.test(s))) return 'Vigente com alterações';
    if (/^documento t[eé]cnico/i.test(s)) return 'Referência (não é norma)';
    if (/^vigente/i.test(sj) || (!sj && /^(vigente|em vigor|publicada|em aplica|em uso)/i.test(s))) return 'Vigente';
    return 'A confirmar';
  }

  function elos(v) {
    var t = str(v);
    if (!t) return [];
    if (/todos os elos/i.test(t)) return ['Captura', 'Aquicultura', 'Beneficiamento', 'Comercialização'];
    var out = [];
    t.split(/[;,]/).forEach(function (p) {
      p = p.trim().toLowerCase();
      var e = null;
      if (/^captura/.test(p)) e = 'Captura';
      else if (/^(aquicultura|produ)/.test(p)) e = 'Aquicultura';
      else if (/^benefici/.test(p)) e = 'Beneficiamento';
      else if (/^transporte/.test(p)) e = 'Transporte';
      else if (/^comerciali/.test(p)) e = 'Comercialização';
      if (e && out.indexOf(e) < 0) out.push(e);
    });
    return out;
  }

  function onde(r) {
    var f = str(r['Frente']).toUpperCase();
    if (ONDE[f]) return ONDE[f];
    var loc = str(r['UF/Município']) + ' ' + str(r['Título oficial']);
    for (var i = 0; i < MUN_GO.length; i++) if (loc.indexOf(MUN_GO[i]) >= 0) return 'Goiás';
    return 'Rio de Janeiro';
  }

  function municipio(r) {
    if (str(r['Frente']).toUpperCase() !== 'OUT') return '';
    var u = str(r['UF/Município']);
    if (u && u !== 'GO' && u !== 'RJ') return u;
    var m = str(r['Título oficial']).match(/Munic[ií]pio d[eao] ([^:—]+)/);
    return m ? m[1].trim() : '';
  }

  function link(v) {
    var t = str(v);
    var m = t.match(/https:\/\/[^\s;,]+/);
    if (m) return m[0];
    m = t.match(/http:\/\/[^\s;,]+/);
    return m ? m[0] : '';
  }

  function normalize(rows) {
    return rows.filter(function (r) { return /^[A-Z]{2,3}-\d+/.test(str(r['ID'])); }).map(function (r) {
      var d = dateOf(r);
      return {
        id: str(r['ID']),
        frente: str(r['Frente']),
        esfera: str(r['Esfera']) || 'Sem esfera',
        onde: onde(r),
        mun: municipio(r),
        titulo: str(r['Título oficial']),
        tipo: str(r['Tipo']),
        orgao: str(r['Órgão emissor']),
        numero: str(r['Número/Ano']),
        dataTxt: str(r['Data de publicação']),
        ano: d ? d.y : null,
        dataP: d ? (d.from ? 'ano (do número)' : d.p) : 'sem data',
        dataOrd: d ? d.y * 10000 + (d.m || 0) * 100 + (d.d || 0) : null,
        dataFmt: d ? (d.p === 'dia' ? String(d.d).padStart(2, '0') + '/' + String(d.m).padStart(2, '0') + '/' + d.y : String(d.y)) : '',
        situacao: situacao(r),
        situacaoTxt: str(r['Situação jurídica']) || str(r['Situação']),
        tema: str(r['Tema']),
        elos: elos(r['Elo da cadeia']),
        resumo: str(r['Resumo do requisito']),
        criticidade: str(r['Criticidade']),
        bpf: str(r['Relação com BPF/APPCC']),
        link: link(r['Link oficial']),
        status: str(r['Status da análise']),
        aplic: str(r['Aplicabilidade']),
        obs: str(r['Observações']),
        motivo: str(r['Motivo da retirada/inativação'])
      };
    });
  }

  function idsOf(text) {
    var t = str(text), out = [], m;
    var rg = /\b([A-Z]{2,3})-(\d{3})\s+a\s+\1-(\d{3})\b/g;
    while ((m = rg.exec(t))) {
      for (var i = +m[2]; i <= +m[3]; i++) out.push(m[1] + '-' + String(i).padStart(3, '0'));
    }
    t = t.replace(rg, ' ');
    var one = /\b(FED|INT|RJ|AP|GO|OUT)-\d{3}\b/g;
    while ((m = one.exec(t))) out.push(m[0]);
    return out.filter(function (x, i) { return out.indexOf(x) === i; });
  }

  // liga alertas, pendências e citações às normas
  function attach(norms, alerts, pends) {
    var byId = {};
    norms.forEach(function (n) { byId[n.id] = n; n.alertas = []; n.pends = []; n.cita = []; n.citadaPor = []; });
    norms.forEach(function (n) {
      idsOf([n.obs, n.situacaoTxt, n.resumo, n.motivo].join(' ')).forEach(function (id) {
        if (id !== n.id && byId[id] && n.cita.indexOf(id) < 0) { n.cita.push(id); byId[id].citadaPor.push(n.id); }
      });
    });
    (alerts || []).forEach(function (a) {
      if (!str(a['Código'])) return;
      var al = { cod: str(a['Código']), tipo: str(a['Tipo de alerta']), desc: str(a['Descrição']), impacto: str(a['Impacto em P2/P3']), status: str(a['Status']), resp: str(a['Responsável']) };
      idsOf(a['ID P1']).forEach(function (id) { if (byId[id]) byId[id].alertas.push(al); });
    });
    (pends || []).forEach(function (p) {
      if (!str(p['Código']) || /^resolvid/i.test(str(p['Status']))) return;
      var ids = idsOf(p['ID P1']);
      if (ids.length > 12) return; // pendências gerais (revisão de uma frente inteira) não marcam norma por norma
      var pe = { cod: str(p['Código']), desc: str(p['Descrição']), crit: str(p['Criticidade']), resp: str(p['Responsável']), prazo: str(p['Prazo']).slice(0, 10), status: str(p['Status']), decisao: str(p['Decisão']) };
      ids.forEach(function (id) { if (byId[id]) byId[id].pends.push(pe); });
    });
    return norms;
  }

  var api = { normalize: normalize, attach: attach, idsOf: idsOf, ELOS: ELOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Norm = api;
})(this);
