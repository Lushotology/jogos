"use strict";
/* Competições */
/* ---------- BASE DE DADOS EDITÁVEL: competições ----------
   type: "league" (pontos corridos), "cup" (mata-mata) ou "groups" (fase de grupos + mata-mata).
   groups = quantidade de grupos (de 4 equipes).                                                    */
const ids = k => BLOCKS[k].ids.slice();
const P = (k, s) => s.trim().split(/\s+/).map(x => k + "." + x);
const WC32 = "bra arg fra ger esp por eng ita ned uru col jpn mex usa bel cro mar sen kor aus sui den chi ecu can pol swe tur nga irn ksa cmr";
const WC48_EXTRA = "par per egy crc pan ukr aut gha civ alg tun nor rsa jam ven bol";
const COMPS = [
  { id: "bra_a", grp: "Brasil", name: "Campeonato Brasileiro Série A", type: "league", teams: ids("BRA_A") },
  { id: "bra_b", grp: "Brasil", name: "Campeonato Brasileiro Série B", type: "league", teams: ids("BRA_B") },
  { id: "bra_c", grp: "Brasil", name: "Campeonato Brasileiro Série C", type: "seriec", teams: ids("BRA_C") },
  { id: "cdb", grp: "Brasil", name: "Copa do Brasil", type: "cup", legs: 2, teams: [...ids("BRA_A"), ...P("BRA_A", "bot int cea"), ...P("BRA_B", "spo goi cui cha cri crb ago nau rem")] },
  { id: "lib", grp: "América do Sul", name: "Copa Libertadores", type: "groups", legs: 2, groupDbl: true, groups: 8, teams: [...P("BRA_A", "fla pal bot flu sao gre cru cam int cor"), ...P("ARG", "boc riv rac ind est vel tal lan"), ...ids("SULA")] },
  { id: "sula", grp: "América do Sul", name: "Copa Sul-Americana", type: "groups", legs: 2, groupDbl: true, groups: 8, teams: [...P("BRA_A", "vas san bah for cap rbb vit cea mir juv"), ...P("ARG", "slo rce"), ...P("BRA_B", "spo cfc goi cui ame nov vnv ava cha cri crb pon gua bsp ope pay rem ama amg itu")] },
  { id: "pl", grp: "Europa", name: "Premier League", type: "league", teams: ids("ENG") },
  { id: "liga", grp: "Europa", name: "La Liga", type: "league", teams: ids("ESP") },
  { id: "seriea", grp: "Europa", name: "Serie A italiana", type: "league", teams: ids("ITA") },
  { id: "bund", grp: "Europa", name: "Bundesliga", type: "league", teams: ids("GER") },
  { id: "l1", grp: "Europa", name: "Ligue 1", type: "league", teams: ids("FRA") },
  { id: "ucl", grp: "Europa", name: "Champions League", type: "groups", legs: 2, groupDbl: true, groups: 8, teams: [...P("ENG", "mci ars liv che mun"), ...P("ESP", "rma bar atm rso vil"), ...P("ITA", "int mil juv nap ata"), ...P("GER", "bay bvb b04 rbl"), ...P("FRA", "psg asm losc"), ...P("EUR", "ben por spo aja psv fey cel clb gal sal")] },
  { id: "uel", grp: "Europa", name: "Europa League", type: "groups", legs: 2, groupDbl: true, groups: 8, teams: [...P("ENG", "tot new avl whu bha cry eve"), ...P("ESP", "ath bet sev val gir cel"), ...P("ITA", "rom laz fio bol tor gen"), ...P("GER", "vfb sge wob bmg scf tsg"), ...P("FRA", "om ogcn rcl srfc"), ...P("EUR", "bra bes ran")] },
  /* grupos e chaveamento iguais aos de 2025 */
  { id: "mwc", grp: "Mundo", name: "Mundial de Clubes", type: "groups", groups: 8, fixed: [["BRA_A.pal","EUR.por","MUN.ahl","MUN.mia"],["FRA.psg","ESP.atm","BRA_A.bot","MUN.sea"],["GER.bay","MUN.auc","ARG.boc","EUR.ben"],["BRA_A.fla","MUN.esp","ENG.che","MUN.laf"],["ARG.riv","MUN.ura","MUN.mty","ITA.int"],["BRA_A.flu","GER.bvb","MUN.uls","MUN.sun"],["ENG.mci","MUN.wyd","MUN.ain","ITA.juv"],["ESP.rma","MUN.hil","MUN.pac","EUR.sal"]], teams: ["BRA_A.pal","EUR.por","MUN.ahl","MUN.mia","FRA.psg","ESP.atm","BRA_A.bot","MUN.sea","GER.bay","MUN.auc","ARG.boc","EUR.ben","BRA_A.fla","MUN.esp","ENG.che","MUN.laf","ARG.riv","MUN.ura","MUN.mty","ITA.int","BRA_A.flu","GER.bvb","MUN.uls","MUN.sun","ENG.mci","MUN.wyd","MUN.ain","ITA.juv","ESP.rma","MUN.hil","MUN.pac","EUR.sal"] },
  { id: "wc", grp: "Mundo", name: "Copa do Mundo", type: "groups", groups: 8, teams: P("SEL", WC32),
    formats: { 32: { groups: 8, teams: P("SEL", WC32) }, 48: { groups: 12, teams: P("SEL", WC32 + " " + WC48_EXTRA) } } },
  { id: "ca", grp: "Mundo", name: "Copa América", type: "groups", groups: 4, teams: P("SEL", "bra arg uru col chi ecu par per ven bol usa mex can crc pan jam") },
  { id: "euro", grp: "Mundo", name: "Eurocopa (formato simplificado)", type: "groups", groups: 4, teams: P("SEL", "fra ger esp por eng ita ned bel cro den sui pol swe tur ukr aut") }
];
const COMP_BY_ID = Object.fromEntries(COMPS.map(c => [c.id, c]));
