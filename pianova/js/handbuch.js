// Keyboard-Handbuch zum Yamaha EZ-310: Knöpfe (Daten in knoepfe.js), Leuchttasten, Keys to Success, Songbook, Duo-Modus. Fakten aus den Yamaha-Dokumenten (siehe „Quellen“ auf der Seite).
{
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],R=document.documentElement;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),ic=n=>`<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`,k=(...a)=>a.map(x=>`<kbd>${x}</kbd>`).join('');
// Favoriten und Haken gehören der Person, die gerade spielt. Eigener Eintrag, getrennt vom Lernstand der App (pianova.*, riff.*).
// Ansicht (Kinder oder Erwachsene) und Filter gelten nur, solange die Seite offen ist: Beim Öffnen passt sie immer zum Profil.
const WR=window.WER||{id:'marcel'},FACH='play01.handbuch.'+WR.id;
const S={p:WR.kids?'k':'e',modus:0,q:'',kat:'',hand:'',filter:'',fav:[],teile:{}};
try{const x=JSON.parse(localStorage.getItem(FACH)||'{}');if(Array.isArray(x.fav))S.fav=x.fav.filter(n=>n>=1&&n<=152);if(x.teile&&typeof x.teile==='object')S.teile=x.teile}catch(e){}
const merk=()=>{if(WR.halt)return;try{localStorage.setItem(FACH,JSON.stringify({fav:S.fav,teile:S.teile}))}catch(e){}};
const kids=()=>S.p==='k',T=(a,b)=>kids()?a:b;

/* Kategorien und Bereiche laut Yamaha-Songliste, taste = Zifferntaste der Kategorie */
/* Alle 152 Songs: Nummer|Titel|Komponist|Lernhand|deutscher Name. Geprüft gegen Owner’s Manual und Data List */
const LIEDER=`
1|Demo|Yamaha|-|
2|Blinding Lights|Tesfaye, Martin u. a.|LR|
3|Despacito|Fonsi, Ender u. a.|LR|
4|Love Me Like You Do|Martin, Kotecha u. a.|LR|
5|Closer|Taggart, Kennett u. a.|LR|
6|Shake It Off|Swift, Martin, Shellback|LR|
7|Faded|Walker, Froen u. a.|LR|
8|Someone You Loved|Capaldi, Kohn u. a.|LR|
9|Firestone|Gorvell-Dahll u. a.|LR|
10|Waiting For Love|Al Fakir, Pontare u. a.|LR|
11|Wolves|Gomez, Rosen u. a.|LR|
12|Circles|Post, Gunesberk u. a.|LR|
13|Bad Habits|Sheeran, McDaid, Gibson|LR|
14|Frère Jacques|Traditional|R|Bruder Jakob
15|Der Froschgesang|Traditional|R|
16|Aura Lee|Traditional|R|
17|London Bridge|Traditional|R|
18|Sur le pont d'Avignon|Traditional|R|Auf der Brücke von Avignon
19|Old MacDonald Had a Farm|Traditional|LR|Old MacDonald hat ’ne Farm
20|Nedelka|Traditional|R|
21|Aloha Oe|Liliuokalani|R|
22|Sippin' Cider Through a Straw|Traditional|R|
23|Old Folks at Home|Foster|R|
24|Bury Me Not on the Lone Prairie|Traditional|R|
25|Santa Lucia|Longo|R|
26|If You're Happy and You Know It|Traditional|R|Wenn du glücklich bist
27|Beautiful Dreamer|Foster|R|
28|Greensleeves|Traditional|R|
29|Kalinka|Traditional|R|
30|Holdilia Cook|Traditional|R|
31|Ring de Banjo|Foster|R|
32|Auld Lang Syne|Traditional|R|Nehmt Abschied, Brüder
33|Funiculi Funicula|Denza|R|
34|Largo (from the New World)|Dvořák|R|Aus der Neuen Welt
35|Brahms' Lullaby|Brahms|R|Guten Abend, gut’ Nacht
36|Liebesträume Nr. 3|Liszt|R|
37|Pomp and Circumstance|Elgar|R|
38|Chanson du Toreador|Bizet|R|Auf in den Kampf, Torero
39|Jupiter, the Bringer of Jollity|Holst|R|Die Planeten
40|The Polovetsian Dances|Borodin|R|Polowetzer Tänze
41|Die Moldau|Smetana|R|
42|Salut d'Amour op. 12|Elgar|R|Liebesgruß
43|Humoresques|Dvořák|R|
44|Symphony No. 9 (from the New World, 4th movement)|Dvořák|R|Aus der Neuen Welt
45|Furusato|Okano|LR|
46|Aogeba Toutoshi|Traditional|LR|
47|Haruga Kita|Okano|LR|
48|Soushunfu|Nakada|LR|
49|Momiji|Okano|LR|
50|Akatonbo|Yamada|R|
51|Sicilienne / Fauré|Fauré|R|
52|Swan Lake|Tschaikowski|R|Schwanensee
53|Grand March (Aida)|Verdi|R|Triumphmarsch
54|Serenade for Strings in C major, op. 48|Tschaikowski|R|Streicherserenade
55|Pizzicato Polka|J. Strauss II|R|
56|Romance de Amor|Traditional|R|
57|Menuett BWV Anh. 114|Bach|LR|
58|Ave Verum Corpus|Mozart|LR|
59|Radetzky Marsch|J. Strauss I|R|
60|Wenn ich ein Vöglein wär|Traditional|LR|
61|Die Lorelei|Silcher|LR|
62|Home Sweet Home|Bishop|LR|
63|Scarborough Fair|Traditional|LR|
64|My Old Kentucky Home|Foster|LR|
65|Loch Lomond|Traditional|LR|
66|Silent Night|Gruber|LR|Stille Nacht
67|Deck the Halls|Traditional|LR|
68|O Christmas Tree|Traditional|LR|O Tannenbaum
69|Sonata Pathétique 2nd Adagio Cantabile|Beethoven|LR|Pathétique
70|Ave Maria / J. S. Bach - Gounod|Bach, Gounod|LR|
71|Jesus bleibet meine Freude|Bach|LR|
72|Prelude op. 28-15 "Raindrop"|Chopin|LR|Regentropfen-Prélude
73|Nocturne op. 9-2|Chopin|LR|
74|Etude op. 10-3 "Chanson de l'adieu"|Chopin|LR|
75|Romanze (Serenade K. 525)|Mozart|LR|Eine kleine Nachtmusik
76|Arabesque|Burgmüller|LR|
77|La Chevaleresque|Burgmüller|LR|
78|Für Elise|Beethoven|LR|
79|Turkish March|Mozart|LR|Türkischer Marsch
80|24 Preludes op. 28-7|Chopin|LR|
81|Annie Laurie|Traditional|LR|
82|Jeanie with the Light Brown Hair|Foster|LR|
83|Valse op. 64-1 "Petit Chien"|Chopin|LR|Minutenwalzer
84|Menuett / Beethoven|Beethoven|LR|
85|Andante grazioso (Sonate K. 331)|Mozart|LR|
86|Melodie (Album für die Jugend)|Schumann|LR|
87|Fröhlicher Landmann (Album für die Jugend)|Schumann|LR|
88|Von fremden Ländern und Menschen (Kinderszenen)|Schumann|LR|
89|Thema (Impromptus D. 935-3)|Schubert|LR|
90|Invention Nr. 1|Bach|LR|
91|Gavotte / J. S. Bach|Bach|LR|
92|Arietta / Grieg|Grieg|LR|
93|To a Wild Rose|MacDowell|LR|An eine wilde Rose
94|Für Elise (Basic)|Beethoven|LR|
95|Für Elise (Advanced)|Beethoven|LR|
96|Twinkle Twinkle Little Star (Basic)|Traditional|LR|Funkel, funkel, kleiner Stern
97|Twinkle Twinkle Little Star (Advanced)|Traditional|LR|Funkel, funkel, kleiner Stern
98|Turkish March (Basic)|Mozart|LR|Türkischer Marsch
99|Turkish March (Advanced)|Mozart|LR|Türkischer Marsch
100|Ode to Joy (Basic)|Beethoven|LR|Freude, schöner Götterfunken
101|Ode to Joy (Advanced)|Beethoven|LR|Freude, schöner Götterfunken
102|The Entertainer (Basic)|Joplin|LR|
103|The Entertainer (Advanced)|Joplin|LR|
104|Londonderry Air (Basic)|Traditional|LR|Danny Boy
105|Londonderry Air (Advanced)|Traditional|LR|Danny Boy
106|The Last Rose of Summer (Basic)|Traditional|LR|Letzte Rose
107|The Last Rose of Summer (Advanced)|Traditional|LR|Letzte Rose
108|Amazing Grace (Basic)|Traditional|LR|
109|Amazing Grace (Advanced)|Traditional|LR|
110|O du lieber Augustin|Traditional|LR|
111|Mary Had a Little Lamb|Traditional|LR|Mary hat ein kleines Lamm
112|When Irish Eyes Are Smiling|Ball|LR|
113|Little Brown Jug|Traditional|LR|
114|Ten Little Indians|Traditional|LR|
115|On Top of Old Smoky|Traditional|LR|
116|My Darling Clementine|Montrose|LR|
117|Oh! Susanna|Foster|LR|
118|Red River Valley|Traditional|LR|
119|Turkey in the Straw|Traditional|LR|
120|Muffin Man|King|LR|
121|Pop Goes the Weasel|Traditional|LR|
122|Grandfather's Clock|Work|LR|
123|Camptown Races|Foster|LR|
124|When the Saints Go Marching In|Traditional|LR|
125|Yankee Doodle|Traditional|LR|
126|Battle Hymn of the Republic|Traditional|LR|
127|I've Been Working on the Railroad|Traditional|LR|
128|American Patrol|Meacham|LR|
129|Down by the Riverside|Traditional|LR|
130|O Christmas Tree|Traditional|LR|O Tannenbaum
131|We Wish You a Merry Christmas|Traditional|LR|
132|Im Mai|Traditional|LR|
133|Mary Had a Little Lamb|Traditional|LR|Mary hat ein kleines Lamm
134|Yankee Doodle|Traditional|LR|
135|Ten Little Indians|Traditional|LR|
136|Scarborough Fair|Traditional|LR|
137|Three Blind Mice|Traditional|LR|
138|Battle Hymn of the Republic|Traditional|LR|
139|My Darling Clementine|Montrose|LR|
140|The Cuckoo|Traditional|LR|
141|London Bridge|Traditional|LR|
142|Close Your Hands, Open Your Hands|Rousseau|LR|
143|Rhythm & Touch Tutor 01|Yamaha|R|
144|Rhythm & Touch Tutor 02|Yamaha|R|
145|Rhythm & Touch Tutor 03|Yamaha|R|
146|Rhythm & Touch Tutor 04|Yamaha|R|
147|Rhythm & Touch Tutor 05|Yamaha|R|
148|Rhythm & Touch Tutor 06|Yamaha|R|
149|Rhythm & Touch Tutor 07|Yamaha|R|
150|Rhythm & Touch Tutor 08|Yamaha|R|
151|Rhythm & Touch Tutor 09|Yamaha|R|
152|Rhythm & Touch Tutor 10|Yamaha|R|`;
const KAT=[['DEMO',1,1,'','Demo','Klangbeispiel'],['POP',2,13,1,'Pop-Hits','Pop-Hits'],['FAVORITE',14,50,2,'Bekannte Lieder','Volkslieder und Klassik'],['INSTRUMENT MASTER',51,59,3,'Andere Instrumente','Stücke für andere Klänge als Klavier'],['PIANO ENSEMBLE',60,75,4,'Klavier im Ensemble','Klavierstücke, solo und im Ensemble'],['PIANO SOLO',76,93,5,'Klavier allein','Bekannte Klavierstücke'],['LEARN TO PLAY',94,109,6,'Zum Lernen','Für Keys to Success, je Basic und Advanced'],['FAVORITE WITH STYLE',110,129,7,'Mit Begleitband','Zum Spielen mit Begleitautomatik'],['DUET',130,142,8,'Zu zweit','Für zwei Personen, auch allein spielbar'],['RHYTHM & TOUCH TUTOR',143,152,9,'Rhythmus','Timing und Anschlagstärke üben']];
const LEICHT={96:'y',100:'y',94:'b',98:'b',102:'b',104:'b',106:'b',108:'b'},TIPP=[14,17,26,111];
const SONGS=LIEDER.trim().split('\n').map(z=>{const[n,t,w,h,a]=z.split('|'),nr=+n;return{nr,t,w,h,a,kat:KAT.findIndex(x=>nr>=x[1]&&nr<=x[2]),such:(n.padStart(3,'0')+' '+n+' '+t+' '+w+' '+a).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'')}});
const nr3=n=>String(n).padStart(3,'0'),song=n=>SONGS[n-1];
/* Übungsüberschriften aus dem Yamaha Song Book (Basic), frei übersetzt */
const PLAN={96:['Takt 1 und 2','Takt 3 und 4','Beides zusammen: Takt 1 bis 4','Der letzte Schritt','Den letzten Schritt wiederholen','Ganzes Lied'],
100:['Töne rauf und runter','Auf einmal beide Hände','Punktierter Rhythmus','Rätselstelle: C C D E …','Der Wechsel','Fleißig üben','Die schwarze Taste','Beide Hände zusammen','Im Zickzack zum E','Erst rechts, dann links','Rechte Hand mit Streichern','Ganzes Lied'],
94:['Aufwärmen: das Halbton-Geheimnis','Üben mit Orchester','Aufwärmen: einfache Begleitung','Üben mit beiden Händen','Üben, zweite Hälfte','Erster Teil im Rückblick','Aufwärmen: der Sprungwettbewerb','Lauter E','Links! Rechts! Links! Rechts!','Zweiter Teil im Rückblick','Ganzes Lied']};
const plan=n=>PLAN[n]||['Abschnitt 1','Abschnitt 2','Abschnitt 3','Ganzes Lied'],kann=n=>n>=2&&n<=142;
const fort=n=>{const p=plan(n),d=S.teile[n]||[];return p.filter((_,i)=>d[i]).length/p.length};

/* Ton */
let ac;const ton=(m,l=.5)=>{try{ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume();const f=440*2**((m-69)/12),t=ac.currentTime;[[1,.22],[2,.1],[3,.045],[4,.02]].forEach(([h,g])=>{const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=f*h;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.006);v.gain.exponentialRampToValueAtTime(.0008,t+l+.5/h);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+l+.6)})}catch(e){}};
const klick=()=>{try{const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;o.frequency.value=1500;v.gain.setValueAtTime(.09,t);v.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+.06)}catch(e){}};
// Der Ton heißt B wie in der App, das kleine H ist das Zeichen auf dem Tasten-Aufkleber
const NAME=['C','Cis','D','Dis','E','F','Fis','G','Gis','A','Ais','B'],KREUZ={1:'C♯',3:'D♯',6:'F♯',8:'G♯',10:'A♯'},nam=m=>T('',KREUZ[m%12])||NAME[m%12],tnam=m=>nam(m)+(m%12===11?'<small class="hz">H</small>':''),schw=m=>[1,3,6,8,10].includes(m%12);
const kb=(lo,hi,o={})=>{const W=[];for(let m=lo;m<=hi;m++)if(!schw(m))W.push(m);const b=100/W.length;let h='';for(let m=lo;m<=hi;m++){const s=schw(m),i=W.filter(x=>x<m).length,x=s?i*b-b*.3:i*b;h+=`<button class="${s?'b':'w'} ${o.kl?o.kl(m):''}" data-m="${m}" style="left:${x}%;width:${s?b*.6:b}%" aria-label="Taste ${nam(m)}"${o.stumm?' tabindex="-1"':''}>${!s&&o.namen?`<i>${o.namen(m)}</i>`:''}</button>`}return`<div class="kb" style="--h:${o.h||190}px" id="${o.id||''}">${h}</div>`};
const taste=(r,m)=>$(`[data-m="${m}"]`,r);

/* Kleine Szenen für die Startseite */
const tas=(x,y,n,f)=>Array.from({length:n},(_,i)=>`<rect x="${x+i*22}" y="${y}" width="20" height="58" rx="3" fill="${f(i)}"/>`).join('')+Array.from({length:n-1},(_,i)=>[2,6].includes(i%7)?'':`<rect x="${x+i*22+14}" y="${y}" width="13" height="34" rx="2" fill="#0D0B12"/>`).join('');
const BILD={knopf:`<rect x="34" y="8" width="178" height="92" rx="10" fill="#EDE8E0"/><circle cx="60" cy="34" r="13" fill="#fff" stroke="#B9AF9F" stroke-width="2"/><path d="M60 34v-9" stroke="#8B5CF6" stroke-width="3" stroke-linecap="round"/>${[0,1,2,3].map(i=>`<rect x="${86+i*30}" y="20" width="22" height="11" rx="3" fill="${i===2?'#8B5CF6':'#fff'}" stroke="#B9AF9F" stroke-width="1.5"/><rect x="${86+i*30}" y="40" width="22" height="11" rx="3" fill="#fff" stroke="#B9AF9F" stroke-width="1.5"/>`).join('')}<path d="M34 64h178v36H34z" fill="#fff"/><path d="M59 64v36M84 64v36M109 64v36M134 64v36M159 64v36M184 64v36" stroke="#B9AF9F"/>`,licht:`<path d="M122 40 96-6h72z" fill="#8B5CF6" opacity=".45"/>${tas(24,40,9,i=>i===4?'#A78BFA':'#EFEAE4')}`,stufen:[0,1,2,3].map(i=>`<rect x="${32+i*42}" y="${70-i*17}" width="38" height="${40+i*17}" rx="5" fill="${['#8F5C39','#A96E44','#C4834F','#F0B98C'][i]}"/>`).join('')+'<path d="m177-1 3.700 7.600 8.300 1.200-6 5.800 1.400 8.300-7.400-3.900-7.400 3.900 1.400-8.300-6-5.800 8.300-1.200z" fill="#E3BE5C"/>',buch:[['096',14,'#F0C3A3'],['100',40,'#B79CFA'],['111',66,'#F0C3A3']].map(([n,y,c],i)=>`<g transform="translate(${i*8} 0)"><rect x="34" y="${y-6}" width="150" height="22" rx="7" fill="#352654"/><text x="44" y="${y+10}" font-family="ui-monospace,Menlo,monospace" font-weight="700" font-size="14" fill="${c}">${n}</text><rect x="82" y="${y+2}" width="${[82,64,74][i]}" height="6" rx="3" fill="#8D7DB5"/></g>`).join(''),duo:`${tas(24,40,9,i=>i<4?'#F0B98C':i===4?'#EFEAE4':'#B79CFA')}<circle cx="66" cy="18" r="11" fill="#F0B98C"/><circle cx="180" cy="18" r="11" fill="#B79CFA"/><path d="M48 40a18 14 0 0 1 36 0zM162 40a18 14 0 0 1 36 0z" fill="#fff" opacity=".22"/>`};
const szene=n=>`<svg viewBox="0 0 246 92" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${BILD[n]}</svg>`;

const br=t=>t.replace('/','/<wbr>').replace('.&D','.&<wbr>D');

/* Navigation */
const NAV=[['start','start','Start','Start'],['knoepfe','knopf','Knöpfe','Knöpfe'],['leuchttasten','licht','Leuchttasten','Leuchten'],['keys','stufen','Keys to Success','Schritte'],['songbook','buch','Songbook','Songs'],['duo','duo','Duo-Modus','Duo']];
let ort='start',uhr=[];const spaeter=(f,ms)=>uhr.push(setTimeout(f,ms)),stopp=()=>{uhr.forEach(clearTimeout);uhr=[]};
const pico=(b,t)=>`<div class="pico nurk"><img src="bilder/pico-${b}.webp" alt="" width="440" height="440"><p>${t}</p></div>`;
const klapp=(i,t,inn,offen)=>`<details${offen?' open':''}><summary>${ic(i)}<span>${t}</span>${ic('pfeil')}</summary><div class="in">${inn}</div></details>`;
const offenH=t=>`<div class="offen">${ic('info')}<p><b>Nicht verifiziert:</b> ${t}</p></div>`;
const songZ=s=>{const f=fort(s.nr),a=[s.a,s.w==='Traditional'?'':s.w].filter(Boolean).join(' · ')||'Traditional';return`<div class="song"><button class="auf" data-song="${s.nr}"><span class="nr">${nr3(s.nr)}</span><span><b>${esc(s.t)}</b><small>${esc(a)}</small></span><span class="meta">${LEICHT[s.nr]||TIPP.includes(s.nr)?`<span class="leicht">${T('Leicht','Für Anfänger')}</span>`:''}${f?`<span class="fort${f===1?' voll':''}" role="img" aria-label="${Math.round(f*100)} Prozent geübt"><i style="width:${f*100}%"></i></span>`:''}<span class="hand ${s.h==='-'?'X':s.h}">${s.h==='-'?'–':s.h}</span></span></button><button class="herz" data-fav="${s.nr}" aria-pressed="${S.fav.includes(s.nr)}" aria-label="${esc(s.t)} als Favorit">${ic('herz')}</button></div>`};

const V={
start(){const akt=Object.keys(S.teile).map(Number).filter(n=>fort(n)>0).sort((a,b)=>(fort(a)===1)-(fort(b)===1)||fort(b)-fort(a)).slice(0,3);
return`<section class="hero"><div><div class="st"><h1>${T('Dein Keyboard zeigt dir, wo es langgeht','Alles, was dein EZ‑310 beim Lernen kann')}</h1><p class="lead">${T('Die Tasten leuchten, du drückst sie. Pico erklärt dir, wie das geht.','Knöpfe, Leuchttasten, Lernabschnitte, 152 Songs und Spielen zu zweit: kurz erklärt und zum Ausprobieren.')}</p></div><img class="nurk" src="bilder/pico-hallo.webp" alt="Pico, der Waschbär, winkt" width="440" height="440"></div>
<div class="geraet"><div class="pult"><span class="gitter"></span><div class="lcd">SONG<br><b>111</b></div><span class="gitter"></span></div>${kb(48,83,{h:T(200,180),id:'heldkb',stumm:1})}</div></section>
<section class="st"><h2>${T('Was möchtest du entdecken?','Fünf Bereiche')}</h2><div class="wege">${[['knoepfe','knopf',T('Knopf-Detektive','Die Knöpfe'),T('Tipp auf einen Knopf und hör, was er kann.','Was macht welcher Knopf? Bedienfeld zum Antippen, mit Anleitungen.')],['leuchttasten','licht','Leuchttasten',T('Drei Arten zu üben: hören, mitspielen, in Ruhe finden.','Listening, Timing und Waiting im direkten Vergleich, mit Übungstastatur.')],['keys','stufen','Keys to Success',T('Lerne ein Lied in kleinen Häppchen.','Songs in Abschnitte zerlegen, Punkte sammeln, weiterkommen.')],['songbook','buch','Songbook',T('152 Lieder. Such dir eins aus!','Alle 152 Songs mit Nummer, Kategorie und Lernhand.')],['duo','duo','Duo-Modus',T('Zwei spielen gleichzeitig auf einem Keyboard.','Tastaturteilung, Bedienung und sechs Spielideen.')]].map(x=>`<a href="#${x[0]}"><span class="bild">${szene(x[1])}</span><h3>${x[2]}</h3><p>${x[3]}</p></a>`).join('')}</div></section>
${akt.length?`<section class="st"><h2>Hier geht’s weiter</h2><div class="liste">${akt.map(n=>songZ(song(n))).join('')}</div></section>`:''}`},

knoepfe(){const KN=KNOEPFE;return`<section class="st"><h1>${T('Knopf-Detektive','Was macht welcher Knopf?')}</h1><p class="lead">${T('Tipp auf einen Knopf. Pico sagt dir, was er kann.','Tipp auf einen Knopf. Die Erklärung erscheint unten.')}</p>
${kids()?`<div class="fall"><img src="bilder/pico-hallo.webp" alt="" width="440" height="440"><div><p id="frage" aria-live="polite">Findest du alle Knöpfe?</p><div class="krow"><button class="btn vi" id="fall">${ic('lupe')}<span>Fall lösen</span></button><button class="btn" id="nochmal" hidden>${ic('ton')}<span>Noch mal hören</span></button></div></div></div>`:`<div class="regeln"><p><b class="rot">Rot</b> gilt für Songs, also fertige Lieder.</p><p><b class="blau">Blau</b> gilt für Styles, also die Begleitband. Der schwarze Knopf SONG/STYLE wechselt.</p><p><b class="rahmen">Eingerahmt</b> heißt: grauen SHIFT-Knopf halten und den Knopf dazu drücken.</p></div>
<div class="seg" role="group" aria-label="Modus"><button data-kmod="s">Song-Modus</button><button data-kmod="y">Style-Modus</button></div>`}
<div class="feldk" id="feldk">${KN.G.map(g=>`<div class="kgr"><h2>${g[0]}</h2><div class="ktas" style="--n:${g[1]}">${g[2].map(x=>`<button class="kt ${x.c||''}" data-knopf="${x.id}">${x.n?`<span>${br(x.n)}</span>`:`<span class="rot">${br(x.s)}</span>`}<i aria-hidden="true">${x.d??''}</i>${x.y?`<span class="blau">${br(x.y)}</span>`:''}${x.h?`<small>${x.h}</small>`:''}</button>`).join('')}</div></div>`).join('')}</div></section>
<div id="kinfo" role="status" hidden></div>
<section class="st nure"><h2>So geht’s: Schritt für Schritt</h2><div class="klapp">${KN.R.map(r=>klapp('stufen',r[0],`<ol class="schritte">${r[1].map(s=>`<li><span>${s}</span></li>`).join('')}</ol>${r[2]?`<p>${r[2]}</p>`:''}`)).join('')}</div></section>
<section class="st nure"><h2>Wenn etwas komisch ist</h2><div class="klapp">${KN.P.map(r=>klapp('info',r[0],`<p>${r[1]}</p>`)).join('')}</div></section>`},

leuchttasten(){const M=[['ohr','LISTENING','Hören',T('Das Keyboard spielt vor. Du hörst nur zu.','Das Keyboard spielt den gewählten Part vor. Du hörst zu und prägst ihn dir ein.')],['takt','TIMING','Im richtigen Moment',T('Drück im richtigen Moment. Welche Taste, ist egal!','Nur der Zeitpunkt zählt. Auch bei falscher Taste erklingt der richtige Ton.')],['warte','WAITING','Warten',T('Das Lied wartet, bis du die richtige Taste findest.','Der Song hält an, bis du die richtige Taste spielst.')]];
return`<section class="st"><h1>${T('Drei Arten, mit Licht zu üben','Leuchttasten und die drei Lernmodi')}</h1><p class="lead">${T('Wähl eine Karte und probier sie gleich aus.','Die Tasten, die du als Nächstes spielen sollst, leuchten nacheinander auf. Yamaha nennt die drei Modi zusammen „3-Step Lesson“.')}</p>
<div class="modi" role="group" aria-label="Lernmodus">${M.map((m,i)=>`<button class="modus" data-modus="${i}" aria-pressed="${S.modus===i}"><div>${ic(m[0])}<span><b>${m[1]}</b><small>Lektion ${i+1} · ${m[2]}</small></span></div><p>${m[3]}</p></button>`).join('')}</div>
<div class="buehne"><div class="steuer"><button class="btn ku" id="los">${ic('play')}<span>Starten</span></button><p id="sagt" aria-live="polite"></p><div class="lcd" id="lcd"></div></div><div class="noten" id="noten"></div>${kb(60,72,{h:T(230,200),id:'lkb',namen:tnam})}<p class="klein">Übungstastatur mit den ersten sieben Tönen von „Mary Had a Little Lamb“. Sie bildet das Prinzip nach, nicht die genaue Anzeige des EZ-310. Mit Ton.</p></div></section>
<section class="st"><h2>${T('Was ist der Unterschied?','Der Unterschied auf einen Blick')}</h2><div class="vgl" id="vgl"></div></section>
<section class="st"><h2>${T('Wann nehme ich was?','So setzt du die Modi ein')}</h2><div class="klapp">${[
['ohr','LISTENING: zuerst zuhören',T('<p>Nimm Listening, wenn du ein Lied noch nicht kennst. Setz dich hin, hör zu und schau auf die Lichter.</p><p><b>Probier das:</b> Hör „Mary Had a Little Lamb“ (Nr. 111) zweimal. Beim zweiten Mal summst du mit.</p><p><b>Picos Tipp:</b> Finger weg von den Tasten. Zuhören ist auch Üben!</p>','<p><b>So funktioniert es:</b> Lektion 1 spielt den gewählten Part vor. Mitspielen ist nicht vorgesehen, es geht ums Einprägen.</p><p><b>Wann:</b> bei jedem neuen Song und immer dann, wenn der Rhythmus einer Stelle unklar ist.</p><p><b>Übung:</b> Song Nr. 111 mit rechter Hand auswählen, zweimal hören, beim zweiten Mal mitsingen oder leise mitklopfen.</p><p><b>Für Anfänger:</b> immer hier beginnen, aber kurz halten. Zwei Durchgänge reichen.</p>')],
['takt','TIMING: den Rhythmus spüren',T('<p>Nimm Timing, wenn du das Lied schon im Ohr hast. Jetzt drückst du genau dann, wenn der nächste Ton kommt.</p><p><b>Probier das:</b> Nimm nur einen Finger und eine Taste. Das ganze Lied erklingt trotzdem richtig!</p><p><b>Picos Tipp:</b> Zähl laut mit: eins, zwei, drei, vier.</p>','<p><b>So funktioniert es:</b> In Lektion 2 wird nur das Timing bewertet. Selbst bei falschen Tasten klingt der richtige Ton. Danach folgt eine Bewertung in vier Stufen, und die Lektion beginnt von vorn.</p><p><b>Wann:</b> wenn die Töne sitzen, der Fluss aber fehlt. Oder als Einstieg für Kinder, die vor allem Rhythmus spüren sollen.</p><p><b>Übung:</b> Song Nr. 111 mit einem Finger auf einer einzigen Taste „durchtippen“, danach mit den leuchtenden Tasten.</p><p><b>Für Anfänger:</b> gut für schnelle Erfolge. Achtung: Falsche Tasten fallen hier nicht auf, deshalb danach zu Waiting wechseln.</p>')],
['warte','WAITING: die richtigen Tasten finden',T('<p>Nimm Waiting, wenn du die Tasten lernen willst. Du hast so viel Zeit, wie du brauchst.</p><p><b>Probier das:</b> Such die leuchtende Taste, drück sie, dann leuchtet die nächste.</p><p><b>Picos Tipp:</b> Es gibt kein Zuspät. Lass dir Zeit!</p>','<p><b>So funktioniert es:</b> In Lektion 3 pausiert der Song, bis die richtige Taste kommt. Mit der Funktion „Your Tempo“ (039, ab Werk an) passt sich das Tempo deinem Spiel an. Triffst du nicht, spielt ein Hinweiston („Guide“, Funktion 040) die richtige Note leicht verzögert vor.</p><p><b>Wann:</b> beim ersten Lernen der Tasten und an Stellen, die immer wieder haken.</p><p><b>Übung:</b> Song Nr. 100, nur rechte Hand, in Waiting durchspielen. Danach dieselbe Stelle in Timing.</p><p><b>Für Anfänger:</b> der wichtigste Modus. Hier passiert das eigentliche Lernen der Tasten.</p>')]].map((d,i)=>klapp(d[0],d[1],d[2],i===0&&!kids())).join('')}</div>
${pico('lob','Mein Weg: erst hören, dann in Ruhe die Tasten finden, dann im Takt spielen. Nach zehn Minuten machen wir Pause!')}</section>
<section class="st nure"><h2>Am Gerät</h2><div class="klapp">${klapp('stufen','Eine Lektion starten',`<ol class="schritte"><li><span>${k('SONG/STYLE')} drücken, bis „SONG“ im Display leuchtet.</span></li><li><span>Song wählen (keine Demo- oder eigenen Songs).</span></li><li><span>Mit ${k('R/1')} und ${k('L/2')} rechte Hand, linke Hand oder beide wählen. Manche Songs haben nur eine rechte Hand.</span></li><li><span>${k('3-STEP LESSON')} mehrmals drücken: 1 Listening, 2 Timing, 3 Waiting, danach aus.</span></li><li><span>${k('START/STOP')} beendet die Lektion.</span></li></ol><p>Während der Lektion wechselt der Klang automatisch auf 000. Dual und Split sind dann nicht nutzbar.</p>`,1)}${klapp('licht','Leuchttasten aus- und einschalten',`<ol class="schritte"><li><span>${k('SHIFT')} halten und die Klangkategorie ${k('PERC.&DRUMS')} drücken.</span></li><li><span>Mit ${k('+/YES')} oder ${k('−/NO')} umschalten.</span></li><li><span>Mit ${k('SHIFT')} verlassen.</span></li></ol><p>Ab Werk ist das Licht an. Es leuchten auch die Tasten, die du selbst drückst, und die Tasten laufender MIDI-Songs. Bei Audio-Songs leuchtet nichts.</p>`)}${klapp('duo','So unterstützt du dein Kind','<ul class="punkte"><li>Bei Listening gemeinsam hören und mitsingen. Das hilft mehr als jede Erklärung.</li><li>Bei Waiting nicht vorsagen. Die leuchtende Taste ist die Hilfe, du bist das Publikum.</li><li>Lieber fünfmal vier Takte als einmal das ganze Lied.</li><li>Aufhören, solange es Spaß macht. Für jüngere Kinder sind 5 bis 10 Minuten genug.</li></ul><p class="klein">Empfehlungen von PLAY 01, nicht von Yamaha.</p>')}</div></section>`},

keys(){return`<section class="st"><h1>${T('Ein Lied in kleinen Häppchen','Keys to Success: Song für Song in Abschnitten')}</h1><p class="lead">${T('Ein ganzes Lied ist viel auf einmal. Darum lernst du erst ein kleines Stück, dann das nächste.','Jeder Song ist in Steps aufgeteilt. Du übst die Schlüsselstellen einzeln, bekommst Punkte und spielst am Ende das ganze Lied.')}</p>
<div class="pfad" id="pfad"></div>
<div class="buehne"><div class="probe"><div class="skala"><label for="pz">${T('Wie viele Punkte schaffst du? Zieh den Knopf!','Beispiel-Punktzahl für diesen Durchgang')}</label><input type="range" id="pz" min="0" max="100" value="72"><div class="marke"><span>0</span><span>ab 60 geschafft</span><span>100</span></div></div><output class="punkt" id="pw" for="pz">72</output><button class="btn ku" id="spiel">${ic('play')}<span></span></button><div class="sterne" id="sterne" role="img"></div></div><p id="kmeld" aria-live="polite" style="font-size:18px;font-weight:600"></p></div>
<p class="klein">Vereinfachtes Beispiel mit vier Schritten. Wie viele Steps ein Song am EZ-310 hat, ist je Song verschieden.</p>${pico('begeistert','Ab 60 Punkten geht es von allein weiter. Wenn nicht, spielst du dasselbe Stück einfach noch mal. So wird es jedes Mal leichter!')}</section>
<section class="st"><h2>${T('Zwei Helfer, zwei Aufgaben','Keys to Success und 3-Step Lesson: der Unterschied')}</h2><p class="lead">${T('Keys to Success sucht aus, <b>welches Stück</b> du übst. Die drei Lichter-Modi sagen, <b>wie</b> du es übst.','Keys to Success bestimmt, <b>welchen Abschnitt</b> du übst. Die 3-Step Lesson bestimmt, <b>wie</b> du übst, und läuft durch den ganzen Song. Beides lässt sich kombinieren.')}</p>
<div class="seg" role="group" aria-label="Ansicht"><button data-an="k">Nur Keys to Success</button><button data-an="d">Nur 3-Step Lesson</button><button data-an="b">Beides zusammen</button></div><div class="raster" id="raster"></div><p id="rtext" aria-live="polite" style="font-weight:600;min-height:3em"></p></section>
<section class="st nure"><h2>Bedienung und Details</h2><div class="klapp">${klapp('stufen','Keys to Success starten',`<ol class="schritte"><li><span>Song wählen, am besten aus LEARN TO PLAY (094 bis 109).</span></li><li><span>${k('KEYS TO SUCCESS')} drücken. Im Display stehen „Step01“ und die Hand (R, L oder LR).</span></li><li><span>${k('START/STOP')} drücken. Nach dem Einzählen läuft der Abschnitt.</span></li><li><span>Am Ende erscheint die Punktzahl. Ab 60 startet der nächste Step von selbst, darunter wird wiederholt.</span></li><li><span>Mit ${k('+/YES')} und ${k('−/NO')} springst du zu einem anderen Step, auch ohne zu bestehen.</span></li></ol>`,1)}${klapp('stern','Punkte, Sterne und Speichern',`<ul class="punkte"><li>Möglich mit den Songs 002 bis 142.</li><li>Ein Stern nach dem ersten Step, zwei auf dem Weg, drei nach dem letzten.</li><li>Bei „beide Hände“ zählt ein Step nur, wenn beide Hände gut spielen.</li><li>Der letzte Step ist immer der ganze Song.</li><li>Der Stand wird gespeichert. Löschen: Modus aus, Song wählen, ${k('SHIFT')} halten und ${k('KEYS TO SUCCESS')} drücken, mit ${k('+/YES')} bestätigen.</li></ul>`)}${klapp('warte','Schwierigen Abschnitt mit Waiting üben',`<ol class="schritte"><li><span>Keys to Success einschalten und den Step wählen.</span></li><li><span>${k('3-STEP LESSON')} mehrmals drücken, bis die gewünschte Lektion erscheint.</span></li><li><span>Zurück: ${k('3-STEP LESSON')} drücken, bis wieder „StepXX“ erscheint.</span></li></ol><p>In der Kombination wird der Step nicht als bestanden gespeichert. Danach also einmal ohne Lektion spielen.</p>`)}${klapp('duo','So unterstützt du dein Kind','<ul class="punkte"><li>Pro Tag ein neuer Abschnitt, dazu einer von gestern.</li><li>Hängt es, wechsle für diesen Abschnitt zu Waiting oder nimm nur eine Hand.</li><li>Lob den Weg: „Das hat heute schon viel flüssiger geklungen.“ 60 Punkte sind bestanden, 100 sind nicht nötig.</li></ul><p class="klein">Empfehlungen von PLAY 01, nicht von Yamaha.</p>')}</div></section>`},

songbook(){return`<section class="st"><h1>${T('Welches Lied spielst du heute?','Songbook: alle 152 Songs')}</h1><p class="lead">${T('Tipp ein Lied an. Dann siehst du, wie du es am Keyboard findest.','Nummern, Titel, Kategorien und Lernhand stammen aus der Songliste von Yamaha.')}</p>
<div class="tipps">${[[96,'Yamaha empfiehlt es zum Anfangen.'],[100,T('Eine berühmte Melodie, ganz einfach gemacht.','Von Yamaha als sehr einfach beschrieben.')],[111,T('Das Lämmchen kommt mit.','Kurz und bekannt, mit Begleitband.')],[14,T('Nur mit der rechten Hand.','Nur rechte Hand, vielen als „Bruder Jakob“ bekannt.')]].map(([n,t])=>`<button data-song="${n}"><span class="nr">${nr3(n)}</span><b>${esc(song(n).a||song(n).t)}</b><small>${t}</small></button>`).join('')}</div></section>
<section><div class="feld">${ic('lupe')}<input id="q" type="search" autocomplete="off" aria-label="Songs durchsuchen" placeholder="${T('Lied oder Nummer suchen','Titel, Komponist, Nummer oder deutscher Name')}"><button id="qx" aria-label="Suche leeren" hidden>${ic('zu')}</button></div><div class="such"><div class="scroll" id="f1" role="group" aria-label="Filter"></div><div class="scroll" id="f2" role="group" aria-label="Kategorie"></div></div><p class="klein" id="zahl" aria-live="polite" style="margin-top:14px"></p><div id="liste"></div></section>`},

duo(){return`<section class="st"><h1>${T('Zwei Spieler, ein Keyboard','Duo-Modus: zu zweit auf Augenhöhe')}</h1><p class="lead">${T('Im Duo-Modus wird das Keyboard in der Mitte geteilt. Beide Seiten können dieselben Töne spielen!','Das Keyboard teilt sich in zwei Bereiche mit demselben Tonumfang. Ihr sitzt nebeneinander und spielt dieselben Töne, ohne euch in die Quere zu kommen.')}</p>
<div class="duo" tabindex="0" aria-label="Schematische Tastaturteilung"><div class="geraet"><div class="spieler"><div>${ic('duo')}Spieler 1, links</div><div>Spieler 2, rechts${ic('duo')}</div></div>${kb(36,96,{h:190,id:'dkb',kl:m=>(m===66?'grenz ':'')+(schw(m)?'':m<=66?'li':'re'),namen:m=>m%12?'':'C'})}</div></div>
<p id="dtext" aria-live="polite" style="font-size:18px;font-weight:600;min-height:3em">${T('Tipp auf eine Taste. Ich zeige dir den gleichen Ton auf der anderen Seite.','Tipp auf eine Taste: Die Partnertaste mit demselben Ton leuchtet auf der anderen Seite.')}</p>
<p class="klein">Schema mit 61 Tasten nach der Abbildung im Yamaha-Handbuch, Seite 18. Die golden umrandete Taste ist die Grenze ab Werk (${T('Fis','F♯')}, Taste 66).</p></section>
<section class="st"><h2>${T('So schaltest du es ein','Ein- und ausschalten')}</h2><div class="zwei"><div class="karte"><ol class="schritte"><li><span>${T('Drück den Knopf','Drücke')} ${k('DUO')}. Im Display erscheint das Duo-Zeichen.</span></li><li><span>${T('Setzt euch nebeneinander. Jeder hat eine Hälfte.','Links und rechts spielen, beide mit demselben Hauptklang.')}</span></li><li><span>${T('Fertig? Drück noch mal','Zum Beenden erneut')} ${k('DUO')}${T('.',' drücken.')}</span></li></ol></div>${kids()?`<div class="karte">${pico('jubel','Lade jemanden ein! Mama, Papa, Geschwister oder Oma: Zu zweit klingt alles größer.')}</div>`:`<div class="karte"><h3>Gut zu wissen</h3><ul class="punkte"><li>Im Duo-Modus gibt es keine Lektionen, kein Dual und kein Harmony/Arpeggio.</li><li>Von Styles läuft nur der Rhythmus.</li><li>Sustain gilt für beide Seiten zugleich.</li><li>Ab Werk kommt die linke Seite aus dem linken, die rechte aus dem rechten Lautsprecher (Funktion 060).</li></ul></div>`}</div>
<div class="klapp nure">${klapp('stufen','Klang links und Grenze ändern',`<ul class="punkte"><li>Anderer Klang für links: ${k('SHIFT')} halten und ${k('DUO')} drücken, Klang wählen, mit ${k('SHIFT')} verlassen.</li><li>Die Grenze liegt ab Werk bei Taste 66 (Yamaha schreibt F♯3) und lässt sich mit Funktion 055 verschieben.</li><li>Bei Aufnahmen landen beide Spieler im selben Part.</li></ul>`)}</div></section>
<section class="st"><h2>${T('Spiele für zwei','Sechs Spielideen für Eltern und Kinder')}</h2><div class="ideen">${[['Echo','Einer spielt drei Töne. Der andere spielt sie auf seiner Seite nach.','Beginn mit zwei Tönen und nimm erst einen dazu, wenn das Echo sicher klappt.'],['Frage und Antwort','Spieler 1 spielt eine Frage. Spieler 2 erfindet eine Antwort. Falsch gibt es nicht!','Hör auf dem C auf, dann klingt die Antwort fertig. Endet die Frage auf G, bleibt sie offen.'],['Spiegel','Spielt ganz langsam gleichzeitig dieselbe Taste. Wer führt, wer folgt?','Trainiert Hinhören und Blick. Nach einer Minute wechseln.'],['Bass und Melodie','Spieler 1 drückt immer wieder das C. Spieler 2 spielt ein Lied dazu.','Du übernimmst C und G im ruhigen Puls, das Kind spielt „Mary hat ein kleines Lamm“.'],['Regenwetter','Einer macht Regentropfen, der andere Donner. Erzählt zusammen eine Geschichte.','Leise und laut, schnell und langsam bewusst wechseln: gutes Gefühl für den Anschlag.'],['Kanon','Spielt „Bruder Jakob“. Der Zweite fängt später an.','Einsatz nach zwei Takten. Erst gemeinsam singen, dann spielen.']].map(x=>`<div class="karte"><h3>${x[0]}</h3><p>${x[1]}</p><p class="nure klein"><b>Für dich:</b> ${x[2]}</p></div>`).join('')}</div><p class="klein nure">Spielideen von PLAY 01, nicht von Yamaha.</p></section>
<section class="st nure">${offenH('Die Songs der Kategorie DUET (130 bis 142) sind laut Yamaha für zwei Personen gedacht. Ob sie zusammen mit dem Duo-Modus genutzt werden sollen, steht nicht im Handbuch. Klar ist: Lektionen laufen im Duo-Modus nicht.')}</section>`}
};

/* Knöpfe: Bedienfeld zum Antippen. Kinder hören die Erklärung und lösen Fälle */
// Vorlesen mit der Stimme des Geräts: Picos Aufnahmen gehören zur App (stimme.js), diese Seite ist davon unabhängig
const darfVorlesen=()=>{try{return JSON.parse(localStorage.getItem(WR.stand)||'{}').vorlesen!==false}catch(e){return true}};
const still=()=>{if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel()};
const sprich=t=>{if(typeof speechSynthesis==='undefined')return;still();try{const u=new SpeechSynthesisUtterance(t),w=x=>(/^de[-_]DE/i.test(x.lang)?4:0)+(/premium|enhanced|erweitert|natural|neural|siri/i.test(x.name+x.voiceURI)?8:0)+(/google|anna|petra|helena|katja|viktor/i.test(x.name)?2:0)-(/eloquence|eddy|flo\b|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley/i.test(x.name+x.voiceURI)?6:0),v=speechSynthesis.getVoices().filter(x=>/^de/i.test(x.lang)).sort((a,b)=>w(b)-w(a))[0];u.lang='de-DE';u.rate=.92;u.pitch=1.08;if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}};
function knopfStart(){const K=KNOEPFE.G.flatMap(g=>g[2]),feld=$('#feldk'),info=$('#kinfo');let mod='s',wahl='',fall=-1,offen=0;
const sag=t=>{if(kids()&&darfVorlesen())sprich(t)},frage=t=>{$('#frage').textContent=t};
const malen=()=>{feld.dataset.mod=kids()?'':mod;$$('[data-kmod]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kmod===mod));$$('.kt',feld).forEach(b=>b.setAttribute('aria-pressed',b.dataset.knopf===wahl))};
const zu=()=>{wahl='';info.hidden=true;still();malen()};
const zeig=(id,vor='')=>{wahl=id;const x=K.find(y=>y.id===id),s=x.S?`<div><h3 class="rot">Im Song-Modus: ${x.s}</h3><p>${x.S}</p></div>`:'',y=x.Y?`<div><h3 class="blau">Im Style-Modus: ${x.y}</h3><p>${x.Y}</p></div>`:'';
info.innerHTML=`<button data-kzu aria-label="Erklärung schließen">${ic('zu')}</button>`+(kids()?`<div class="kinder"><div><h3>${x.n||x.s}</h3><p>${vor}${x.kt}</p></div><button class="btn" data-lies>${ic('ton')}<span>Vorlesen</span></button></div>`:`<div class="spalten">${x.t?`<div><h3>${x.n}: ${x.k}</h3><p>${x.t}</p></div>`:''}${mod==='s'?s+y:y+s}${x.h?`<div><h3>Mit SHIFT: <span class="rahmen">${x.h}</span></h3><p>${x.H}</p></div>`:''}</div>`);
info.hidden=false;info.scrollTop=0;malen();const kn=$(`[data-knopf="${id}"]`,feld).getBoundingClientRect(),weg=kn.bottom+14-info.getBoundingClientRect().top;if(weg>0)scrollBy({top:weg,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});sag(vor+x.kt);const l=$('[data-lies]',info);if(l)l.onclick=()=>sprich(vor+x.kt)};
const naechster=()=>{fall=(fall+1)%KNOEPFE.F.length;offen=1;zu();const f=KNOEPFE.F[fall][0];frage(f);$('#fall').hidden=true;$('#nochmal').hidden=false;sag(f)};
feld.onclick=e=>{const b=e.target.closest('[data-knopf]');if(!b)return;const id=b.dataset.knopf;
if(!kids()&&id==='mod'&&wahl==='mod')mod=mod==='s'?'y':'s';
if(offen){if(KNOEPFE.F[fall][1].includes(id)){offen=0;ton(79,.3);frage('Fall gelöst! Super gemacht.');$('#fall').hidden=false;$('#fall span').textContent='Nächster Fall';$('#nochmal').hidden=true;zeig(id,'Richtig! ')}else zeig(id,'Das ist ein anderer Knopf. ');return}
zeig(id)};
$$('[data-kmod]').forEach(b=>b.onclick=()=>{mod=b.dataset.kmod;wahl&&!info.hidden?zeig(wahl):malen()});
info.onclick=e=>{if(e.target.closest('[data-kzu]')){const id=wahl;zu();$(`[data-knopf="${id}"]`,feld)?.focus({preventScroll:true})}};
if(kids()){$('#fall').onclick=naechster;$('#nochmal').onclick=()=>sprich($('#frage').textContent)}malen()}

/* Lernmodi: Übungstastatur */
const MEL=[64,62,60,62,64,64,64];
function modusStart(){const r=$('#lkb');if(!r)return;let i=-1,lauf=0,T0=0,hits=[];const BEAT=720;
const sag=t=>$('#sagt').textContent=t,licht=m=>{$$('.an',r).forEach(e=>e.classList.remove('an'));if(m)taste(r,m).classList.add('an')},knopf=a=>{$('#los').innerHTML=ic(a?'stop':'play')+`<span>${a?'Stopp':'Starten'}</span>`};
const male=()=>$('#noten').innerHTML=MEL.map((m,j)=>`<span class="${j===i?'jetzt':hits[j]||''}">${nam(m)}</span>`).join('');
const L=[['1 LISTEN',T('Hör zu und schau auf die Lichter.','Zuhören: Der Part wird vorgespielt.')],['2 TIMING',T('Drück im Takt. Welche Taste, ist egal!','Tippe im Takt, die Tonhöhe stimmt immer.')],['3 WAITING',T('Such die leuchtende Taste. Du hast Zeit.','Spiele die leuchtende Taste. Das Lied wartet.')]];
const ruhe=t=>{stopp();lauf=0;i=-1;licht();knopf(0);male();if(t)sag(t)};
const neu=()=>{hits=[];ruhe(L[S.modus][1]);$('#lcd').innerHTML='LESSON<br><b>'+L[S.modus][0]+'</b>';vgl()};
function vgl(){const Z=[['',['LISTENING','TIMING','WAITING']],[T('Wer spielt?','Wer spielt?'),['Das Keyboard','Du','Du']],[T('Worauf kommt es an?','Was wird geübt?'),[T('Gut zuhören','Melodie und Rhythmus einprägen'),T('Der richtige Moment','Der richtige Zeitpunkt'),T('Die richtige Taste','Die richtigen Tasten')]],['Falsche Taste?',[T('Kann nicht passieren','Entfällt, du hörst nur zu'),T('Klingt trotzdem richtig','Der richtige Ton erklingt trotzdem'),T('Das Lied wartet','Der Song pausiert')]],[T('Läuft das Lied weiter?','Läuft der Song weiter?'),['Ja','Ja',T('Erst, wenn du triffst','Erst nach der richtigen Taste')]],[T('Bekomme ich Punkte?','Bewertung am Ende'),['Nein','Ja, in vier Stufen','Ja, in vier Stufen']]];$('#vgl').innerHTML=Z.map(z=>`<div>${z[0]}</div>`+z[1].map((x,j)=>`<div class="${j===S.modus?'hell':''}">${x}</div>`).join('')).join('')}
function start(){hits=[];lauf=1;knopf(1);ton(0.1,.01);const d=S.modus;
if(d===2){i=0;licht(MEL[0]);male();sag(L[2][1]);return}
if(d===1){[0,1,2,3].forEach(n=>spaeter(()=>{klick();sag(String(n+1))},n*BEAT));T0=performance.now()+4*BEAT}
const v=d?4*BEAT:200;MEL.forEach((m,j)=>spaeter(()=>{i=j;licht(m);male();if(d){klick();if(j===0)sag('Jetzt!');spaeter(()=>{if(!hits[j]){hits[j]='weg';male()}},340)}else{hits[j]='gut';ton(m,.5)}},v+j*BEAT));
spaeter(()=>{const g=hits.filter(x=>x==='gut').length,n=hits.filter(x=>x==='knapp').length;ruhe(d?T(`${g+n} von 7 Mal im Takt. ${g+n>4?'Klasse!':'Probier es gleich noch mal.'}`,`${g} genau, ${n} knapp, ${7-g-n} verpasst. ${g>4?'Der Puls sitzt.':'Noch einmal, vielleicht mit lautem Mitzählen.'}`):T('Das war das Lied. Jetzt du!','Fertig. Als Nächstes passt Waiting: gleiche Töne, in Ruhe.'))},v+7*BEAT+350)}
$('#los').onclick=()=>lauf?ruhe('Angehalten.'):start();
r.onpointerdown=e=>{const b=e.target.closest('[data-m]');if(b)druck(+b.dataset.m,b)};r.onkeydown=e=>{const b=e.target.closest('[data-m]');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();druck(+b.dataset.m,b)}};
function druck(m,b){if(!lauf){ton(m,.4);return}
if(S.modus===0){sag(T('Jetzt nur zuhören. Gleich bist du dran!','Listening: nur zuhören. Zum Mitspielen einen anderen Modus wählen.'));return}
if(S.modus===1){const t=performance.now()-T0;let j=Math.round(t/BEAT);if(j<0||j>6||hits[j]==='gut'||hits[j]==='knapp')return;const d=Math.abs(t-j*BEAT);if(d>340)return;ton(MEL[j],.45);hits[j]=d<150?'gut':'knapp';sag((d<150?'Genau im Takt!':t<j*BEAT?'Etwas zu früh.':'Etwas zu spät.')+(m!==MEL[j]?T(' Und es klingt trotzdem richtig!',` Gespielt: ${nam(m)}, erklungen: ${nam(MEL[j])}.`):''));male();return}
if(m===MEL[i]){ton(m,.5);hits[i]='gut';i++;if(i>=7){ruhe(T('Geschafft! Alle Tasten gefunden.','Geschafft. Jetzt dieselbe Stelle mit Timing.'));return}licht(0);male();spaeter(()=>licht(MEL[i]),130);sag('Richtig!')}else{b.classList.remove('nein');void b.offsetWidth;b.classList.add('nein');sag(T('Fast! Das Lied wartet auf dich.',`Das war ${nam(m)}. Der Song wartet auf ${nam(MEL[i])}.`))}}
$$('[data-modus]').forEach(b=>b.onclick=()=>{S.modus=+b.dataset.modus;merk();$$('[data-modus]').forEach(x=>x.setAttribute('aria-pressed',x===b));neu()});neu()}

/* Keys to Success */
function keysStart(){let ist=0,an='b',wahl=[2,1];const N=['Abschnitt 1','Abschnitt 2','Abschnitt 3','Ganzes Lied'];
const zeig=()=>{$('#pfad').innerHTML=N.map((n,i)=>`<div class="teil ${i<ist?'ok':i===ist?'jetzt':''}"><h3>${n}${i<ist?ic('haken'):''}</h3><div class="takte" aria-hidden="true">${Array.from({length:12},(_,j)=>`<i class="${i===3||Math.floor(j/4)===i?'an':''}"></i>`).join('')}</div><p class="klein">${i<ist?'Geschafft':i===ist?'Jetzt dran':i===3?'Zum Schluss':'Kommt noch'}</p></div>`).join('');
const st=ist===0?0:ist<3?(ist===1?1:2):ist===3?2:3;$('#sterne').innerHTML=[1,2,3].map(x=>`<svg class="ic ${x<=st?'an':''}"><use href="#i-stern"/></svg>`).join('');$('#sterne').setAttribute('aria-label',st+' von 3 Sternen');$('#spiel span').textContent=ist>3?'Noch mal von vorn':N[ist]+' spielen'};
const sag=t=>$('#kmeld').textContent=t;$('#pz').oninput=e=>$('#pw').textContent=e.target.value;sag(T('Such dir eine Punktzahl aus und spiel los.','Stell eine Punktzahl ein und spiel den Abschnitt.'));
$('#spiel').onclick=()=>{if(ist>3){ist=0;zeig();sag('Auf ein Neues.');return}const p=+$('#pz').value;if(p>=60){[60,64,67].forEach((m,i)=>spaeter(()=>ton(m,.3),i*110));const w=N[ist];ist++;sag(ist>3?T('Das ganze Lied! Drei Sterne für dich.','Ganzer Song bestanden: drei Sterne. Der Modus schaltet sich danach von selbst aus.'):`${p} Punkte: ${w} geschafft. Weiter mit ${N[ist]}.`)}else sag(T(`${p} Punkte. Fast! Spiel das Stück gleich noch mal.`,`${p} Punkte. Unter 60 wird der Abschnitt wiederholt.`));zeig()};
const D=['Listening','Timing','Waiting'],IC=['ohr','takt','warte'];
const rast=()=>{$$('[data-an]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.an===an));$('#raster').innerHTML='<span></span>'+N.map(n=>`<span>${n}</span>`).join('')+D.map((d,y)=>`<span>${ic(IC[y])}${d}</span>`+N.map((n,x)=>`<button data-x="${x}" data-y="${y}" class="${an==='b'?(x===wahl[1]&&y===wahl[0]?'beide':''):an==='k'?(x===wahl[1]?'kts':''):(y===wahl[0]?'drei':'')}" aria-pressed="${an==='b'&&x===wahl[1]&&y===wahl[0]}" aria-label="${n}, ${d}"></button>`).join('')).join('');
$('#rtext').textContent=an==='k'?T(`Du übst nur dieses Stück: ${N[wahl[1]]}. Danach gibt es Punkte.`,`Ein Abschnitt am Stück: ${N[wahl[1]]}, mit Punktzahl von 0 bis 100. Ab 60 geht es weiter.`):an==='d'?T(`Du übst das ganze Lied mit ${D[wahl[0]]}.`,`Der ganze Song im Modus ${D[wahl[0]]}, ohne Aufteilung in Abschnitte.`):T(`${N[wahl[1]]} mit ${D[wahl[0]]}: genau das Stück, genau so, wie du es brauchst.`,`${N[wahl[1]]} im Modus ${D[wahl[0]]}: ideal für eine Stelle, die hakt. Der Step wird dabei nicht als bestanden gespeichert.`)};
$('#raster').onclick=e=>{const b=e.target.closest('button');if(b){wahl=[+b.dataset.y,+b.dataset.x];rast()}};$$('[data-an]').forEach(b=>b.onclick=()=>{an=b.dataset.an;rast()});zeig();rast()}

/* Songbook */
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'').trim();
function treffer(){const w=norm(S.q).split(/\s+/).filter(Boolean);return SONGS.filter(s=>w.every(x=>/^\d+$/.test(x)?nr3(s.nr).includes(x)||s.such.includes(x):s.such.includes(x))&&(S.kat===''||s.kat===+S.kat)&&(!S.hand||(S.hand==='L'?s.h==='LR':s.h===S.hand))&&(S.filter!=='fav'||S.fav.includes(s.nr))&&(S.filter!=='leicht'||LEICHT[s.nr]||TIPP.includes(s.nr))&&(S.filter!=='akt'||(fort(s.nr)>0&&fort(s.nr)<1))&&(S.filter!=='fertig'||fort(s.nr)===1))}
function buchListe(){if(!$('#liste'))return;const t=treffer();$('#qx').hidden=!S.q;
$('#f1').innerHTML=[['','Alle Hände'],['R',T('Rechte Hand','R · rechte Hand')],['L',T('Linke Hand','L · linke Hand')],['LR',T('Beide Hände','LR · beide Hände')]].map(x=>`<button data-hand="${x[0]}" aria-pressed="${S.hand===x[0]}">${x[1]}</button>`).join('')+'<span class="trenn"></span>'+[['leicht',T('Leicht','Für Anfänger')],['fav','Favoriten'],['akt','Angefangen'],['fertig','Geschafft']].map(x=>`<button data-filter="${x[0]}" aria-pressed="${S.filter===x[0]}">${x[1]}</button>`).join('');
$('#f2').innerHTML=`<button data-kat="" aria-pressed="${S.kat===''}">Alle<small>152</small></button>`+KAT.map((x,i)=>`<button data-kat="${i}" aria-pressed="${S.kat===String(i)}">${T(x[4],x[0])}<small>${x[2]-x[1]+1}</small></button>`).join('');
$('#zahl').textContent=(t.length===1?'1 Song':t.length+' Songs')+(S.hand==='L'?'. Kein Song ist nur für links. Bei diesen kannst du die linke Hand einzeln üben (Taste L/2).':'');
$('#liste').innerHTML=t.length?KAT.map((x,i)=>{const l=t.filter(s=>s.kat===i);return l.length?`<div class="kat"><h2>${T(x[4],x[0])}</h2><span class="klein">${T('',x[5]+' · ')}${nr3(x[1])}${x[2]>x[1]?' bis '+nr3(x[2]):''}${x[3]?' · Kategorietaste '+x[3]:''}</span></div><div class="liste">${l.map(songZ).join('')}</div>`:''}).join(''):`<div class="karte" style="margin-top:20px"><h3>Kein Song passt dazu</h3><p>${T('Probier ein anderes Wort oder eine Nummer.','Prüfe die Schreibweise oder nimm einen Filter heraus.')}</p><button class="btn" id="alles" style="justify-self:start">Suche und Filter zurücksetzen</button></div>`}
function buchStart(){const q=$('#q');q.value=S.q;q.oninput=()=>{S.q=q.value;merk();buchListe()};$('#qx').onclick=()=>{S.q=q.value='';merk();buchListe();q.focus()};buchListe()}

/* Fenster */
const D=$('#dlg');const zuD=()=>D.close();
function songD(n){const s=song(n),x=KAT[s.kat],p=plan(n),d=S.teile[n]||[],echt=!!PLAN[n],level=n>=2&&n<=13,f=Math.round(fort(n)*100);
D.innerHTML=`<div class="dk"><div class="dt"><h2 id="dlgt">${esc(s.t)}</h2><button data-zu aria-label="Schließen">${ic('zu')}</button></div>
<div class="schild"><div class="lcd">SONG<b>${nr3(n)}</b></div><div class="st" style="gap:10px;justify-items:start">${s.a?`<p style="font-size:18px;font-weight:600">${esc(s.a)}</p>`:''}<p class="klein">${s.w==='Traditional'?'Volkslied (Traditional)':esc(s.w)}</p><button class="btn" data-fav="${n}" aria-pressed="${S.fav.includes(n)}">${ic('herz')}<span>${S.fav.includes(n)?'Favorit':'Als Favorit merken'}</span></button></div></div>
<dl class="dl"><div><dt>Kategorie</dt><dd>${T(x[4],x[0])}</dd></div><div><dt>Lernhand</dt><dd>${{R:'R · nur rechte Hand',LR:'LR · beide Hände','-':'keine, nur zum Hören'}[s.h]}</dd></div><div><dt>Für Anfänger</dt><dd>${LEICHT[n]==='y'?'Ja, Empfehlung von Yamaha':LEICHT[n]?'Ja, vereinfachte Fassung (Basic)':TIPP.includes(n)?'Ja, Empfehlung von PLAY 01':/Advanced/.test(s.t)?'Erst nach der Basic-Fassung':'Keine Angabe'}</dd></div><div><dt>Noten im Song Book</dt><dd>${n===1||n>142?'Nein':n<14?'Nicht im Inhalt aufgeführt':'Ja, kostenlos bei Yamaha'}</dd></div></dl>
<div class="st" style="gap:12px"><h3>${T('So findest du es am Keyboard','So rufst du den Song auf')}</h3><ol class="schritte"><li><span>${k('SONG/STYLE')} drücken, bis „SONG“ leuchtet.</span></li><li><span>Nummer eintippen: ${k(...nr3(n))}</span></li><li><span>${k('START/STOP')} drücken.</span></li></ol><p class="klein nure">Klappt die Eingabe nicht, zuerst ${k('SHIFT')} halten und ${k('FUNCTION')} drücken.${x[3]?` Oder Kategorietaste ${k(x[3])} drücken und mit ${k('+/YES')} blättern.`:''}</p>${level?`<p class="klein nure">Zwei Stufen für die linke Hand: ${k('SHIFT')} halten und ${k('L/2')} drücken wechselt zwischen LEVEL 1 (leicht) und LEVEL 2. Nur vor dem Start.</p>`:''}</div>
${kann(n)?`<div class="st" style="gap:12px"><div class="dt" style="align-items:center"><h3>${T('Deine Schritte','Lernfortschritt')}</h3><span class="klein" id="proz">${f} %</span></div><div class="fort${f===100?' voll':''}" style="width:100%;height:10px;display:block" id="balk"><i style="width:${f}%"></i></div><div class="teile">${p.map((t,i)=>`<button data-teil="${i}" aria-pressed="${!!d[i]}"><span class="k">${ic('haken')}</span><span>${t}</span></button>`).join('')}</div><p class="klein">${echt?'Reihenfolge nach den Übungen im Yamaha Song Book, Titel frei übersetzt. Die Step-Nummern im Display können davon abweichen.':'Beispielhafte Aufteilung. Die echten Abschnitte dieses Songs sind hier nicht verifiziert.'}</p><p class="klein">${T('Tipp an, was du am Keyboard schon geschafft hast.','Zum Abhaken, was am Keyboard schon klappt. Unabhängig vom Fortschritt in den PLAY-01-Songs.')}</p></div>`:n===1?`<p class="lead">Ein Klangbeispiel zum Anhören. Lektionen gibt es dafür nicht.</p>`:`<p class="lead">${T('Hier übst du, im richtigen Moment leise oder kräftig zu drücken. Welche Taste, ist egal.','Hier zählen nur Zeitpunkt und Anschlagstärke, die Taste ist egal. „OK“ heißt: Timing stimmt. „Good!“ heißt: Anschlag stimmt auch. Am Ende gibt es eine Punktzahl.')}</p>`}
${kann(n)?`<div class="karte"><h3>${T('Picos Übungsweg','Empfohlener Übungsweg')}</h3><p>${T('Erst zuhören. Dann mit Waiting die Tasten finden. Dann ab in die kleinen Schritte!',`Zuerst Listening, dann Waiting${s.h==='LR'?' mit der rechten Hand allein':''}, danach Keys to Success Schritt für Schritt. Hakt ein Abschnitt, dort Waiting dazuschalten.`)}</p><p class="klein nure">Empfehlung von PLAY 01.</p></div>`:''}</div>`;D.dataset.n=n;if(!D.open)D.showModal();D.scrollTop=0}
function quellen(){D.dataset.n='';D.innerHTML=`<div class="dk"><div class="dt"><h2 id="dlgt">Quellen und offene Punkte</h2><button data-zu aria-label="Schließen">${ic('zu')}</button></div>
<div class="st"><h3>Offizielle Yamaha-Dokumente</h3><ul class="punkte"><li><a href="https://data.yamaha.com/files/download/other_assets/8/2289918/EZ-310_OM_En_A0_web.pdf">EZ-310 Owner’s Manual</a>: Leuchttasten S. 21, Keys to Success S. 22, 3-Step Lesson S. 23, Duo S. 18, Songliste ab S. 34</li><li><a href="https://data.yamaha.com/files/download/other_assets/5/2309475/EZ-310_RM_DE_A0_web.pdf">EZ-310 Referenzhandbuch (deutsch)</a>: genaue Bedienschritte, S. 43 bis 48, Bedienfeld S. 8 bis 11, Funktionsliste ab S. 60</li><li><a href="https://r2.gear4music.com/media/145/1450781/download_1450781.pdf">EZ-310 Data List</a>: zweite Songliste zum Gegenprüfen</li><li><a href="https://r2.gear4music.com/media/145/1450790/download_1450790.pdf">EZ-310 Song Book</a>: Lernabschnitte der Basic-Songs</li></ul><p class="klein">Alle Unterlagen zum Gerät: manual.yamaha.com/mi/kb-ekb/ez-310/downloads/. Stand der Prüfung: 25. Dezember 2026.</p></div>
<div class="st"><h3>Was geprüft ist</h3><p>Alle 152 Songs: Nummer, Titel, Kategorie und Lernhand stimmen in Owner’s Manual und Data List überein.</p></div>
<div class="st"><h3>Was nicht verifiziert ist</h3><ul class="punkte"><li>Die Zahl der Steps je Song. Für 094, 096 und 100 sind die Übungstitel aus dem Song Book übernommen, die Display-Nummern können abweichen.</li><li>Die Abschnitte von Nr. 111 und allen übrigen Songs. Sie sind als Beispiel gekennzeichnet.</li><li>Ob die DUET-Songs zusammen mit dem Duo-Modus gedacht sind.</li><li>Was genau in den Style-Gruppen (zum Beispiel WORLD 1 und WORLD 2) steckt. Die Beschreibungen sind aus den Namen abgeleitet.</li><li>Die Knöpfe sind nach einem Foto des Bedienfelds gezeichnet und nicht am Gerät ausprobiert.</li><li>Die Partnertasten im Duo-Schema sind aus der Abbildung im Handbuch abgeleitet, nicht am Gerät ausprobiert.</li></ul></div>
<div class="st"><h3>Was von PLAY 01 stammt</h3><p>Übungswege, Elterntipps, Spielideen und die deutschen Namen hinter den Titeln sind Ergänzungen und stehen so nicht bei Yamaha.</p></div></div>`;if(!D.open)D.showModal()}

/* Duo */
function duoStart(){const r=$('#dkb');let t;const druck=m=>{clearTimeout(t);$$('.an,.an2',r).forEach(e=>e.classList.remove('an','an2'));const li=m<=66,p=li?m+36:m-36,hat=li?p<=96:p>=36&&m>=72;ton(li?m+24:m-12,.6);taste(r,m).classList.add(li?'an2':'an');if(hat)taste(r,p).classList.add(li?'an':'an2');
$('#dtext').textContent=hat?T(`Ein ${nam(m)}! Beide leuchtenden Tasten klingen gleich.`,`${nam(m)}: Taste ${m} ${li?'links':'rechts'} entspricht Taste ${p} auf der anderen Seite.`):T('Diesen Ton gibt es nur auf dieser Seite.','Diese Taste hat auf der anderen Seite keine Partnertaste.');t=setTimeout(()=>$$('.an,.an2',r).forEach(e=>e.classList.remove('an','an2')),2600);uhr.push(t)};
r.onclick=e=>{const b=e.target.closest('[data-m]');if(b)druck(+b.dataset.m)}}
function startStart(){const r=$('#heldkb');let i=0;const F=[64,62,60,62,64,64,64,0,62,62,62,0,64,67,67,0];const z=()=>{$$('.an',r).forEach(e=>e.classList.remove('an'));const m=F[i++%F.length];if(m)spaeter(()=>taste(r,m)?.classList.add('an'),70);spaeter(z,520)};if(matchMedia('(prefers-reduced-motion:reduce)').matches)[60,64,67].forEach(m=>taste(r,m).classList.add('an'));else z();r.onpointerdown=e=>{const b=e.target.closest('[data-m]');if(b)ton(+b.dataset.m,.5)}}

function zeichne(oben){stopp();still();R.dataset.p=S.p;$$('[data-prof]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.prof===S.p));
// Wer aus „Werkzeuge“ kommt, kehrt dorthin zurück
const HEIM=new URLSearchParams(location.search).get('von')==='werkzeuge'?'./#werkzeuge':'./#start';{const h=$('.heim');if(h)h.href=HEIM}
$('#rail').innerHTML='<a class="logo" href="./#start" aria-label="Zurück zu PLAY 01"><img src="../assets/images/play01-quer.webp" alt="" width="1035" height="190"></a>'+NAV.map(n=>`<a href="#${n[0]}"${n[0]===ort?' aria-current="page"':''}>${ic(n[1])}<span>${innerWidth<=1000?n[3]:n[2]}</span></a>`).join('')+`<button class="q" data-quellen>${ic('info')}<span>Quellen</span></button><a class="zur" href="${HEIM}">${ic('zurueck')}<span>Zurück zur App</span></a>`;
$('#ort').textContent='Handbuch · Yamaha EZ-310';$('#main').innerHTML=V[ort]()+`<section><button class="btn" data-quellen>${ic('info')}Quellen und offene Punkte</button></section>`;
({start:startStart,knoepfe:knopfStart,leuchttasten:modusStart,keys:keysStart,songbook:buchStart,duo:duoStart})[ort]();if(oben)scrollTo(0,0)}
const route=()=>{const h=location.hash.slice(1);ort=V[h]?h:'start';if(D.open)D.close();zeichne(1)};
addEventListener('hashchange',route);let breit=innerWidth<=1000;addEventListener('resize',()=>{const b=innerWidth<=1000;if(b!==breit){breit=b;$$('#rail a:not(.logo):not(.zur) span').forEach((s,i)=>s.textContent=NAV[i][b?3:2])}});
document.addEventListener('click',e=>{const z=s=>e.target.closest(s);let b;
if(b=z('[data-prof]')){S.p=b.dataset.prof;merk();zeichne();return}
if(b=z('[data-fav]')){const n=+b.dataset.fav;S.fav=S.fav.includes(n)?S.fav.filter(x=>x!==n):[...S.fav,n];merk();const an=S.fav.includes(n);$$(`[data-fav="${n}"]`).forEach(x=>{x.setAttribute('aria-pressed',an);const s=$('span',x);if(s)s.textContent=an?'Favorit':'Als Favorit merken'});if(S.filter==='fav'&&ort==='songbook')buchListe();return}
if(b=z('[data-song]')){songD(+b.dataset.song);return}
if(b=z('[data-teil]')){const n=+D.dataset.n,i=+b.dataset.teil,l=[...(S.teile[n]||[])];l[i]=l[i]?0:1;S.teile={...S.teile,[n]:l};merk();b.setAttribute('aria-pressed',!!l[i]);const f=Math.round(fort(n)*100);$('#proz').textContent=f+' %';$('#balk i').style.width=f+'%';$('#balk').classList.toggle('voll',f===100);if(l[i])ton(f===100?79:72,.3);return}
if(z('[data-quellen]')){quellen();return}if(z('[data-zu]')||e.target===D){zuD();return}
if(b=z('[data-hand]')){S.hand=b.dataset.hand}else if(b=z('[data-filter]')){S.filter=S.filter===b.dataset.filter?'':b.dataset.filter}else if(b=z('[data-kat]')){S.kat=b.dataset.kat}else if(z('#alles')){S.q=S.hand=S.filter=S.kat='';$('#q').value=''}else return;
merk();const sl=[$('#f1').scrollLeft,$('#f2').scrollLeft],a=b&&[...b.attributes].find(x=>x.name.startsWith('data-'));buchListe();$('#f1').scrollLeft=sl[0];$('#f2').scrollLeft=sl[1];if(a)$(`.scroll [${a.name}="${a.value}"]`)?.focus({preventScroll:true})});
D.addEventListener('close',()=>{const n=D.dataset.n;if(ort==='songbook')buchListe();else if(ort==='start')zeichne();if(n)$(`[data-song="${n}"]`)?.focus({preventScroll:true})});
if(!WR.halt)route();
}
