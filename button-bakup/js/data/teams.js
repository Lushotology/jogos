"use strict";
/* Times e seleções */
/* ---------- BASE DE DADOS EDITÁVEL: equipes ----------
   Cada linha: id | nome | cor principal | cor secundária | terceira cor (opcional) | habilidade da IA (1 a 5)
   Para editar, basta mudar as linhas abaixo ou acrescentar novas.                                       */
const TEAMS = {};
const BLOCKS = {};
const BLOCK_ORDER = [];
function BLK(key, label, country, raw) {
  BLOCKS[key] = { key, label, country, ids: [] };
  BLOCK_ORDER.push(key);
  raw.trim().split("\n").forEach(line => {
    const [i, name, c1, c2, c3, sk] = line.trim().split("|");
    const id = i.includes(".") ? i : key + "." + i;   // id antigo mantido (saves)
    TEAMS[id] = { id, name, country, league: label, c1: "#" + c1, c2: "#" + c2, c3: c3 ? "#" + c3 : null, skill: +sk };
    BLOCKS[key].ids.push(id);
  });
}
BLK("SEL", "Seleções", "Mundo", `
bra|Brasil|F2D000|0B7A3E|1D4FA3|5
arg|Argentina|7EC8F0|FFFFFF||5
fra|França|1D3F8F|FFFFFF|E30613|5
ger|Alemanha|111111|DD0000|FFCE00|4
esp|Espanha|C8102E|F1BF00||5
por|Portugal|C8102E|0B7A3E|F1BF00|4
eng|Inglaterra|FFFFFF|E30613|1D3F8F|5
ita|Itália|1D5FC1|FFFFFF||4
ned|Países Baixos|F28C00|FFFFFF|1D3F8F|4
uru|Uruguai|7EC8F0|111111||4
col|Colômbia|F2C300|1D3F8F|E30613|4
jpn|Japão|1D4FA3|FFFFFF|E30613|3
mex|México|0B7A3E|FFFFFF|E30613|3
usa|Estados Unidos|FFFFFF|1D3F8F|E30613|3
bel|Bélgica|E30613|111111|F2C300|4
cro|Croácia|FFFFFF|E30613|1D4FA3|4
mar|Marrocos|C1272D|0B7A3E||3
sen|Senegal|0B7A3E|F2C300|E30613|3
kor|Coreia do Sul|E30613|FFFFFF|1D4FA3|3
aus|Austrália|F2C300|0B7A3E||3
sui|Suíça|E30613|FFFFFF||3
den|Dinamarca|C8102E|FFFFFF||3
chi|Chile|E30613|1D4FA3|FFFFFF|3
ecu|Equador|F2C300|1D4FA3|E30613|3
par|Paraguai|E30613|FFFFFF|1D4FA3|2
per|Peru|FFFFFF|E30613||2
ven|Venezuela|7B1E3A|F2C300|1D4FA3|2
bol|Bolívia|0B7A3E|F2C300|E30613|2
can|Canadá|E30613|FFFFFF||3
pol|Polônia|FFFFFF|E30613||3
swe|Suécia|F2C300|1D4FA3||3
tur|Turquia|E30613|FFFFFF||3
nga|Nigéria|0B7A3E|FFFFFF||3
egy|Egito|E30613|FFFFFF|111111|2
irn|Irã|FFFFFF|0B7A3E|E30613|2
ksa|Arábia Saudita|0B7A3E|FFFFFF||2
cmr|Camarões|0B7A3E|E30613|F2C300|2
crc|Costa Rica|E30613|1D4FA3||2
pan|Panamá|E30613|1D4FA3|FFFFFF|2
jam|Jamaica|F2C300|0B7A3E|111111|2
ukr|Ucrânia|F2C300|1D4FA3||3
aut|Áustria|E30613|FFFFFF||3
gha|Gana|FFFFFF|E30613|F2C300|3
civ|Costa do Marfim|F28C00|0B7A3E||3
alg|Argélia|FFFFFF|0B7A3E||3
tun|Tunísia|E30613|FFFFFF||2
nor|Noruega|C8102E|1D3F8F|FFFFFF|4
rsa|África do Sul|F2C300|0B7A3E||2
`);
BLK("BRA_A", "Brasil · Série A", "Brasil", `
BRA_A.cap|Athletico-PR|C8102E|111111||3
BRA_A.cam|Atlético-MG|111111|FFFFFF||4
BRA_A.bah|Bahia|1D4FA3|E30613|FFFFFF|3
BRA_A.cor|Corinthians|FFFFFF|111111||4
BRA_B.cfc|Coritiba|0B7A3E|FFFFFF||2
BRA_A.cru|Cruzeiro|1D4FA3|FFFFFF||4
BRA_A.fla|Flamengo|C8102E|111111||5
BRA_A.flu|Fluminense|7B1E3A|0B7A3E|FFFFFF|4
BRA_A.for|Fortaleza|1D4FA3|E30613|FFFFFF|3
BRA_A.gre|Grêmio|0D80BF|111111|FFFFFF|4
BRA_A.juv|Juventude|0B7A3E|FFFFFF||2
BRA_A.mir|Mirassol|F2C300|0B7A3E||2
BRA_B.nov|Novorizontino|F2C300|111111||2
BRA_A.pal|Palmeiras|006437|FFFFFF||5
BRA_A.rbb|Red Bull Bragantino|FFFFFF|E30613||3
BRA_A.san|Santos|FFFFFF|111111||3
BRA_A.sao|São Paulo|FFFFFF|E30613|111111|4
BRA_A.vas|Vasco da Gama|111111|FFFFFF||3
BRA_B.vnv|Vila Nova|E30613|FFFFFF||1
BRA_A.vit|Vitória|E30613|111111||2
`);
BLK("BRA_B", "Brasil · Série B", "Brasil", `
BRA_B.amg|Athletic-MG|111111|FFFFFF||1
BRA_B.ago|Atlético-GO|E30613|111111||2
BRA_A.bot|Botafogo|111111|FFFFFF||4
BRA_B.bsp|Botafogo-SP|E30613|111111|FFFFFF|1
BRA_A.cea|Ceará|111111|FFFFFF||2
BRA_B.cha|Chapecoense|0B7A3E|FFFFFF||1
BRA_B.crb|CRB|E30613|FFFFFF||1
BRA_B.cri|Criciúma|F2C300|111111||1
BRA_B.cui|Cuiabá|0B7A3E|F2C300||2
BRA_B.fer|Ferroviária|7B1E3A|FFFFFF||1
BRA_B.goi|Goiás|0B7A3E|FFFFFF||2
BRA_B.iti|Inter de Limeira|111111|FFFFFF||1
BRA_A.int|Internacional|E30613|FFFFFF||4
BRA_B.mga|Maringá|111111|F2C300||1
BRA_B.nau|Náutico|E30613|FFFFFF||2
BRA_B.ope|Operário-PR|111111|FFFFFF||1
BRA_B.rem|Remo|0A1F5C|FFFFFF||1
BRA_B.stc|Santa Cruz|E30613|111111|FFFFFF|1
BRA_B.sbe|São Bernardo|F2C300|111111||1
BRA_B.spo|Sport|E30613|111111||2
`);
BLK("BRA_C", "Brasil · Série C", "Brasil", `
abc|ABC|111111|FFFFFF||2
BRA_B.ama|Amazonas|F2C300|111111||1
BRA_B.ame|América-MG|0B7A3E|111111||2
anp|Anápolis|E30613|FFFFFF||1
asa|ASA|111111|FFFFFF||1
BRA_B.ava|Avaí|1D4FA3|FFFFFF||1
bar|Barra|1D4FA3|F2C300||1
bpb|Botafogo-PB|111111|FFFFFF|E30613|2
bru|Brusque|F2C300|0B7A3E|E30613|2
cax|Caxias|7B1E3A|FFFFFF||2
fig|Figueirense|111111|FFFFFF||2
flo|Floresta|0B7A3E|FFFFFF||1
gam|Gama|0B7A3E|FFFFFF||1
goa|Goiatuba|1D4FA3|FFFFFF||1
BRA_B.gua|Guarani|0B7A3E|FFFFFF||1
BRA_B.itu|Ituano|E30613|111111||1
lon|Londrina|4AA8E0|FFFFFF||2
mar|Maranhão|E30613|1D4FA3|FFFFFF|1
nam|Nacional-AM|1D4FA3|FFFFFF||1
BRA_B.pay|Paysandu|4AA8E0|FFFFFF||1
BRA_B.pon|Ponte Preta|111111|FFFFFF||1
ube|Uberlândia|0B7A3E|FFFFFF||1
vre|Volta Redonda|F2C300|111111|FFFFFF|2
ypi|Ypiranga|F2C300|0B7A3E||1
`);
BLK("ARG", "Argentina", "Argentina", `
boc|Boca Juniors|0D3B8E|F2C300||5
riv|River Plate|FFFFFF|E30613||5
rac|Racing Club|7EC8F0|FFFFFF||4
ind|Independiente|E30613|FFFFFF||4
slo|San Lorenzo|0D3B8E|E30613||3
est|Estudiantes|E30613|FFFFFF||4
vel|Vélez Sarsfield|FFFFFF|0D3B8E||3
tal|Talleres|0D3B8E|FFFFFF||3
lan|Lanús|7B1E3A|FFFFFF||3
rce|Rosario Central|F2C300|0D3B8E||3
`);
BLK("SULA", "América do Sul", "América do Sul", `
pen|Peñarol|F2C300|111111||4
nac|Nacional (URU)|FFFFFF|0D3B8E|E30613|4
cco|Colo-Colo|FFFFFF|111111||3
uch|Universidad de Chile|0D3B8E|E30613||3
oli|Olimpia|FFFFFF|111111||3
cer|Cerro Porteño|0D3B8E|E30613||3
anc|Atlético Nacional|0B7A3E|FFFFFF||3
mil|Millonarios|0D3B8E|FFFFFF||3
ldu|LDU Quito|FFFFFF|0D3B8E|E30613|3
bsc|Barcelona SC|F2C300|111111||3
ali|Alianza Lima|0D3B8E|FFFFFF||2
uni|Universitario|F4E1B5|7B1E3A||2
bol|Bolívar|7EC8F0|FFFFFF||2
car|Caracas|7B1E3A|FFFFFF||1
`);
BLK("ENG", "Inglaterra · Premier League", "Inglaterra", `
mci|Manchester City|6CABDD|FFFFFF||5
ars|Arsenal|E30613|FFFFFF||5
liv|Liverpool|C8102E|FFFFFF||5
che|Chelsea|034694|FFFFFF||4
mun|Manchester United|DA291C|111111|FFFFFF|4
tot|Tottenham|FFFFFF|132257||4
new|Newcastle|111111|FFFFFF||4
avl|Aston Villa|670E36|95BFE5||4
whu|West Ham|7A263A|1BB1E7||3
bha|Brighton|0057B8|FFFFFF||3
cry|Crystal Palace|1B458F|C4122E||3
eve|Everton|003399|FFFFFF||3
ful|Fulham|FFFFFF|111111||3
wol|Wolverhampton|FDB913|111111||3
bre|Brentford|E30613|FFFFFF||3
bou|Bournemouth|DA291C|111111||3
nfo|Nottingham Forest|DD0000|FFFFFF||3
lee|Leeds United|FFFFFF|1D428A|F2C300|2
bur|Burnley|6C1D45|99D6EA||2
sun|Sunderland|E30613|FFFFFF||2
`);
BLK("ESP", "Espanha · La Liga", "Espanha", `
rma|Real Madrid|FFFFFF|FEBE10||5
bar|Barcelona|A50044|004D98|EDBB00|5
atm|Atlético de Madrid|CB3524|FFFFFF|272E61|5
sev|Sevilla|FFFFFF|D4021D||3
rso|Real Sociedad|0067B1|FFFFFF||4
bet|Real Betis|0BB363|FFFFFF||3
vil|Villarreal|FBE10F|005187||4
ath|Athletic Club|EE2523|FFFFFF||4
val|Valencia|FFFFFF|111111||3
gir|Girona|E30613|FFFFFF||3
cel|Celta de Vigo|8AC3EE|FFFFFF||3
osa|Osasuna|D91A21|0A346F||2
get|Getafe|005999|FFFFFF||2
mal|Mallorca|E20613|111111||2
ray|Rayo Vallecano|FFFFFF|E30613||2
ala|Alavés|0761AF|FFFFFF||2
esp|Espanyol|0A5EB0|FFFFFF||2
elc|Elche|FFFFFF|0B7A3E||2
lev|Levante|A50044|1D4FA3||2
ovi|Real Oviedo|1D4FA3|FFFFFF||1
`);
BLK("ITA", "Itália · Serie A", "Itália", `
int|Inter de Milão|0068A8|111111||5
mil|Milan|FB090B|111111||5
juv|Juventus|FFFFFF|111111||5
nap|Napoli|12A0D7|FFFFFF||4
rom|Roma|8E1F2F|F0BC42||4
laz|Lazio|87D8F7|FFFFFF||4
ata|Atalanta|1E71B8|111111||4
fio|Fiorentina|482E92|FFFFFF||3
bol|Bologna|1A2F48|A21C26||3
tor|Torino|8A1E41|FFFFFF||3
gen|Genoa|A21C26|1A2F48||2
udi|Udinese|FFFFFF|111111||2
sas|Sassuolo|00A650|111111||2
cag|Cagliari|A21C26|1A2F48||2
lec|Lecce|F2C300|E30613||2
par|Parma|FFFFFF|F2C300|1D4FA3|2
com|Como|0057B8|FFFFFF||2
ver|Hellas Verona|F2C300|1D4FA3||2
pis|Pisa|111111|1D4FA3||1
cre|Cremonese|A21C26|888888||1
`);
BLK("GER", "Alemanha · Bundesliga", "Alemanha", `
bay|Bayern de Munique|DC052D|FFFFFF||5
bvb|Borussia Dortmund|FDE100|111111||4
b04|Bayer Leverkusen|E32221|111111||5
rbl|RB Leipzig|DD0741|FFFFFF||4
vfb|VfB Stuttgart|FFFFFF|E32219||4
sge|Eintracht Frankfurt|111111|E1000F|FFFFFF|3
wob|Wolfsburg|65B32E|FFFFFF||3
bmg|Borussia M'gladbach|FFFFFF|0B7A3E|111111|3
scf|Freiburg|111111|E30613||3
tsg|Hoffenheim|1961B5|FFFFFF||3
m05|Mainz 05|C3141E|FFFFFF||2
fcu|Union Berlin|EB1923|FFFFFF||2
fca|Augsburg|BA3733|0B7A3E|FFFFFF|2
svw|Werder Bremen|1D9053|FFFFFF||3
fch|Heidenheim|E30613|1D4FA3||2
stp|St. Pauli|6B3D1F|FFFFFF||2
koe|1. FC Köln|FFFFFF|E30613||2
hsv|Hamburger SV|FFFFFF|1D4FA3|111111|2
`);
BLK("FRA", "França · Ligue 1", "França", `
psg|Paris Saint-Germain|004170|DA291C|FFFFFF|5
om|Olympique de Marselha|FFFFFF|2FAEE0||4
asm|AS Monaco|E30613|FFFFFF||4
ol|Olympique de Lyon|FFFFFF|1D4FA3|E30613|4
losc|Lille|DA291C|1D4FA3||4
ogcn|Nice|E30613|111111||3
rcl|RC Lens|F2C300|E30613||3
srfc|Rennes|E30613|111111||3
rcsa|Strasbourg|1D4FA3|FFFFFF||3
fcn|Nantes|F2C300|0B7A3E||2
tfc|Toulouse|7B3FA0|FFFFFF||2
sb29|Brest|E30613|FFFFFF||2
aja|Auxerre|FFFFFF|1D4FA3||2
ang|Angers|111111|FFFFFF||1
hav|Le Havre|7EC8F0|1D4FA3||1
lor|Lorient|F28C00|111111||1
met|Metz|7B1E3A|FFFFFF||1
pfc|Paris FC|1D4FA3|FFFFFF||1
`);
BLK("EUR", "Europa · Outras ligas", "Europa", `
ben|Benfica|E30613|FFFFFF||4
por|Porto|1D4FA3|FFFFFF||4
spo|Sporting CP|0B7A3E|FFFFFF||4
bra|Braga|E30613|FFFFFF||3
aja|Ajax|FFFFFF|E30613||4
psv|PSV Eindhoven|E30613|FFFFFF||4
fey|Feyenoord|E30613|FFFFFF|111111|3
alk|AZ Alkmaar|E30613|FFFFFF||3
gal|Galatasaray|F2A900|A50034||4
fen|Fenerbahçe|F2C300|1D4FA3||4
bes|Beşiktaş|111111|FFFFFF||3
cel|Celtic|0B7A3E|FFFFFF||3
ran|Rangers|1D4FA3|FFFFFF||3
clb|Club Brugge|1D4FA3|111111||3
and|Anderlecht|6B2C91|FFFFFF||3
sal|RB Salzburg|E30613|FFFFFF||3
oly|Olympiacos|E30613|FFFFFF||3
sha|Shakhtar Donetsk|F28C00|111111||3
din|Dinamo Zagreb|1D4FA3|FFFFFF||2
yb|Young Boys|F2C300|111111||2
sla|Slavia Praga|E30613|FFFFFF||2
cop|FC Copenhague|FFFFFF|1D4FA3||2
`);


/* participantes do Mundial de Clubes 2025 que não estão nas outras listas */
BLK("MUN", "Mundo · Outros clubes", "Mundo", `
ahl|Al Ahly|E30613|FFFFFF||3
mia|Inter Miami|F7B5CD|111111||3
sea|Seattle Sounders|5D9741|005595||3
auc|Auckland City|0A1F5C|FFFFFF||1
esp|Espérance|C8102E|F2C300||2
laf|Los Angeles FC|111111|C39E6D||3
ura|Urawa Reds|E30613|FFFFFF|111111|3
mty|Monterrey|0A1F5C|FFFFFF||3
uls|Ulsan|1D4FA3|F2C300||2
sun|Mamelodi Sundowns|F2C300|1D4FA3||3
wyd|Wydad|E30613|FFFFFF||2
ain|Al Ain|6B2C91|FFFFFF||2
hil|Al Hilal|1D4FA3|FFFFFF||4
pac|Pachuca|1D4FA3|FFFFFF|C8102E|3
`);

/* texto de contraste para escrever em cima de uma cor */
function inkOn(hex) { const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#111" : "#fff"; }
