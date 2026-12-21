import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
let sharp = null, subsetFont = null, simple = {};
try { sharp = (await import('sharp')).default; } catch {}
try { subsetFont = (await import('subset-font')).default; } catch {}
try { simple = await import('simple-icons'); } catch {}
const { siGithub, siInstagram, siLinkedin, siJavascript, siTypescript, siNodedotjs, siPython, siHtml5, siCss3, siPhp, siCplusplus, siReact, siThreedotjs, siGit, siMysql, siVite, siVisualstudiocode } = simple;

const here = new URL('./', import.meta.url);
const config = JSON.parse(await readFile(new URL('./config.json', here), 'utf8'));
const themes = {
 light:{bg:'#F1F7FF',border:'#C9DDF5',text:'#0A1B35',muted:'#56708F',sq:['#E5F1FF','#B9D8FF','#72B2FF','#2878F0','#1246A3']},
 dark:{bg:'#050D1F',border:'#142E58',text:'#EAF4FF',muted:'#8BAAD5',sq:['#07142C','#102B5B','#1D55A8','#348BFF','#9CCBFF']}
};
const stackIcons = {JavaScript:siJavascript,TypeScript:siTypescript,'Node.js':siNodedotjs,Python:siPython,HTML5:siHtml5,CSS3:siCss3,PHP:siPhp,'C++':siCplusplus,React:siReact,'Three.js':siThreedotjs,Git:siGit,GitHub:siGithub,MySQL:siMysql,Vite:siVite,'VS Code':siVisualstudiocode};
const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let data = null;
try { data = JSON.parse(await readFile(new URL('./data/github.json', here), 'utf8')); } catch {}
const sample = !data;
if (!data) data = {
 sample:true, commits:128, pullRequests:12, issues:8, stars:42, repos:9, followers:0,
 contributions:365, currentStreak:4, longestStreak:18, longestStreakStart:'2026-03-01', longestStreakEnd:'2026-03-18',
 days:Array.from({length:364},(_,i)=>({date:new Date(Date.now()-363*86400000+i*86400000).toISOString().slice(0,10),contributionCount:(i*7%11===0?0:(i*13%8))})),
 languages:{JavaScript:48,Python:22,HTML:14,CSS:10,PHP:6}
};
const out = new URL('./cards/', here); await mkdir(out,{recursive:true});
const fontPath = new URL('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2', import.meta.url);
let font64 = '';
try {
 const bytes = await (await import('node:fs/promises')).readFile(fontPath);
 const glyphs = [...new Set((config.name+config.role+config.location+config.about.map(x=>x.message).join('')+'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .,:;()/_-+>').split(''))].join('');
 if (!subsetFont) throw new Error('subset-font is not installed');
 const subset = await subsetFont(bytes, glyphs, { targetFormat:'woff2' });
 font64 = Buffer.from(subset).toString('base64');
} catch { console.warn('JetBrains Mono subset unavailable; SVGs use monospace fallback. Run npm install to embed it.'); }
const fontCss = font64 ? `@font-face{font-family:JetBrains;src:url(data:font/woff2;base64,${font64}) format('woff2');font-weight:400}` : '';
const iconSvg = (icon,color='#348BFF') => icon ? `<svg viewBox="0 0 24 24" width="26" height="26"><path fill="${color}" d="${icon.path}"/></svg>` : `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8M12 8v8"/></svg>`;
function svgDoc(w,h,body,theme,seed='card') {
 const t=themes[theme];
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><style>${fontCss}
 text{font-family:JetBrains,'JetBrains Mono',monospace}.bg{fill:${t.bg}}.border{stroke:${t.border};stroke-width:2;fill:none}
 .title{fill:${t.text};font-size:25px;font-weight:700}.body{fill:${t.text};font-size:16px}.muted{fill:${t.muted};font-size:13px}
 .tile{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-in-out infinite;animation-delay:var(--d,0s)}
 @keyframes pop{0%,68%,100%{opacity:1;transform:scale(1)}78%,88%{opacity:0;transform:scale(.25)}94%{opacity:0;transform:scale(.25)}}
 .sweep{animation:sweep 12s ease-in-out infinite}@keyframes sweep{0%,20%{transform:translateX(-300px);opacity:0}35%,65%{opacity:.6}80%,100%{transform:translateX(1400px);opacity:0}}
 @media(prefers-reduced-motion:reduce){.tile,.sweep{animation:none!important;opacity:1!important;transform:none!important}}
 </style></defs><rect class="bg" x="1" y="1" width="${w-2}" height="${h-2}" rx="22"/><rect class="border" x="1" y="1" width="${w-2}" height="${h-2}" rx="22"/>${body}</svg>`;
}
const save = async (name,w,h,body,theme) => writeFile(new URL(name, out), svgDoc(w,h,body,theme,name), 'utf8');
const square = (x,y,size,fill,delay=0,rx=2) => `<rect class="tile" style="--d:${delay}s" x="${x}" y="${y}" width="${size}" height="${size}" rx="${rx}" fill="${fill}"/>`;
const label = sample ? `<text x="1210" y="34" text-anchor="end" class="muted" font-size="10">Sample data</text>` : '';
for (const theme of ['light','dark']) {
 const t=themes[theme], shades=t.sq;
 // Header: pixel portrait fallback deliberately abstract until a real portrait is supplied.
 let face='';
 let photoOk=false;
 try { await access(new URL(config.photo.replace(/^/,'../'), import.meta.url)); photoOk=true; } catch {}
 if(photoOk){
  const p=new URL(config.photo.replace(/^/,'../'), import.meta.url);
  if (!sharp) throw new Error('sharp is not installed');
  const {data:raw,info}=await sharp(await readFile(p)).resize(40,40,{fit:'cover'}).removeAlpha().raw().toBuffer({resolveWithObject:true});
  for(let y=0;y<40;y++) for(let x=0;x<40;x++){const i=(y*40+x)*3, lum=(raw[i]*.299+raw[i+1]*.587+raw[i+2]*.114)/255;const k=Math.max(0,Math.min(4,Math.round(lum*4)));face+=square(54+x*7,65+y*7,5,shades[4-k],(x+y*40)*.001,1);}
 } else {
  for(let y=0;y<40;y++)for(let x=0;x<40;x++){const dx=x-20,dy=y-20,inside=(dx*dx/210+dy*dy/310<1),eye=(y>14&&y<18&&(x===13||x===26)),mouth=(y>27&&y<30&&x>15&&x<24);const k=inside?(eye||mouth?4:((x+y)%4===0?3:2)):0;face+=square(54+x*7,65+y*7,5,shades[k],(x+y*40)*.0005,1);}
 }
 let nameGrid='', chars=[...config.name.toUpperCase().slice(0,8)];
 const font5={'D':['11110','10001','10001','10001','10001','10001','11110'],'I':['111','010','010','010','010','010','111'],'N':['10001','11001','10101','10011','10001','10001','10001'],'O':['01110','10001','10001','10001','10001','10001','01110'],'P':['11110','10001','10001','11110','10000','10000','10000'],'H':['10001','10001','10001','11111','10001','10001','10001'],'A':['01110','10001','10001','11111','10001','10001','10001'],'M':['10001','11011','10101','10101','10001','10001','10001'],'F':['11111','10000','10000','11110','10000','10000','10000'],'R':['11110','10001','10001','11110','10100','10010','10001']};
 let gx=570;
 for(const ch of chars){const pat=font5[ch]||font5.D;for(let y=0;y<7;y++)for(let x=0;x<5;x++){const on=pat[y][x]==='1';nameGrid+=square(gx+x*13,125+y*13,10,on?shades[3]:shades[0],(gx+x*13-570)*.0006+(y*5+x)*.003,2);}gx+=75;}
 let noise='';for(let y=0;y<9;y++)for(let x=0;x<48;x++)noise+=square(550+x*13,105+y*13,9,shades[(x*7+y*3)%5],(x+y*48)*.0005,2);
 let gojoImage='';
 try {
  const imageBytes = sharp ? await sharp(await readFile(new URL('./gojo.jpg', import.meta.url))).jpeg({quality:82}).toBuffer() : await (await import('node:fs/promises')).readFile(new URL('./gojo.jpg', import.meta.url));
  gojoImage = `<defs><clipPath id="gojoClip"><rect x="42" y="52" width="450" height="310" rx="18"/></clipPath></defs><image href="data:image/jpeg;base64,${Buffer.from(imageBytes).toString('base64')}" x="42" y="52" width="450" height="310" preserveAspectRatio="xMidYMid slice" clip-path="url(#gojoClip)"/><rect x="42" y="52" width="450" height="310" rx="18" fill="none" stroke="${t.border}" stroke-width="2"/>`;
 } catch {}
 await save(`header-${theme}.svg`,1280,420,`${face}${gojoImage}${noise}${nameGrid}<text x="570" y="270"  class="title" font-size="18">${esc(config.role)}</text><text x="570" y="305" class="muted">${esc(config.location)}</text><text x="54" y="370" class="muted">DinoPhan / PROFILE</text><rect class="sweep" x="550" y="95" width="80" height="140" fill="white" opacity=".18" filter="url(#none)"/>${label}`,theme);
 // About commit log
 let about='';
 config.about.forEach((c,i)=>{const hash=Buffer.from(c.message+c.date).toString('hex').slice(0,7);const y=80+i*58;about+=`<path d="M48 ${y-20}v58" stroke="${shades[3]}" stroke-width="2" stroke-dasharray="3 4"/>${square(42,y-5,12,shades[3],i*.35,2)}<text x="76" y="${y}" class="muted">${hash}</text><text x="160" y="${y}" class="body">${esc(c.message)}${i===0?'  (HEAD -&gt; main)':''}</text><text x="1180" y="${y}" text-anchor="end" class="muted">${esc(c.date)}</text>`;});
 await save(`about-${theme}.svg`,1280,330,`<text x="42" y="45" class="title">git log --graph</text>${about}${label}`,theme);
 // Stack tiles
 let stack='';config.stack.slice(0,16).forEach((s,i)=>{const x=42+(i%8)*150,y=75+Math.floor(i/8)*112;const icon=stackIcons[s];stack+=`<rect x="${x}" y="${y}" width="132" height="88" rx="12" fill="${shades[0]}" stroke="${t.border}"/>${iconSvg(icon,shades[3]).replace('<svg','<svg x="'+(x+53)+'" y="'+(y+12)+'"')}<text x="${x+66}" y="${y+73}" text-anchor="middle" class="body" font-size="12">${esc(s)}</text>`;});
 await save(`stack-${theme}.svg`,1280,300,`<text x="42" y="45" class="title">Tech stack</text>${stack}`,theme);
 // Stats towers
 const stats=[['COMMITS',data.commits],['PULL REQUESTS',data.pullRequests],['ISSUES',data.issues],['STARS',data.stars],['REPOS',data.repos]];
 let bars='';stats.forEach(([n,v],i)=>{const x=48+i*116,h=Math.max(12,Math.log10(Number(v)+1)*55);for(let j=0;j<Math.ceil(h/12);j++)bars+=square(x,235-j*13,72,shades[Math.min(4,Math.floor(j/2)+1)],i*.2+j*.04,2);bars+=`<text x="${x+36}" y="${220-h-12}" text-anchor="middle" class="title" font-size="20">${v}</text><text x="${x+36}" y="266" text-anchor="middle" class="muted" font-size="10">${n}</text>`;});
 await save(`stats-${theme}.svg`,630,300,`<text x="32" y="42" class="title">GitHub stats</text>${bars}${sample?'<text x="598" y="24" text-anchor="end" class="muted">Sample data</text>':''}`,theme);
 // Languages 10x10
 const langEntries=Object.entries(data.languages||{}).sort((a,b)=>b[1]-a[1]).slice(0,5);const total=langEntries.reduce((s,x)=>s+x[1],0)||1;
 let cells='',idx=0;const langColors=shades.slice(1).reverse();
 const counts=langEntries.map(([n,v])=>[n,Math.round(v/total*100)]);
 const assigned=[];for(const [n,p] of counts)for(let j=0;j<p;j++)assigned.push(n);
 while(assigned.length<100)assigned.push('Other');
 for(let y=0;y<10;y++)for(let x=0;x<10;x++){const n=assigned[idx++],li=Math.max(0,langEntries.findIndex(e=>e[0]===n));cells+=square(34+x*19,67+y*19,14,langColors[li%4],idx*.012,2);}
 let legend='';langEntries.forEach(([n,v],i)=>legend+=`<rect x="255" y="${82+i*37}" width="10" height="10" rx="2" fill="${langColors[i%4]}"/><text x="275" y="${92+i*37}" class="body" font-size="13">${esc(n)}</text><text x="575" y="${92+i*37}" text-anchor="end" class="muted">${Math.round(v/total*100)}%</text>`);
 await save(`languages-${theme}.svg`,630,300,`<text x="32" y="42" class="title">Languages</text>${cells}${legend}${sample?'<text x="598" y="24" text-anchor="end" class="muted">Sample data</text>':''}`,theme);
 // Streak full-year graph
 let graph='';const ds=data.days.slice(-364);ds.forEach((d,i)=>{const x=42+(i%52)*22,y=80+Math.floor(i/52)*22;const level=d.contributionCount?Math.min(4,Math.ceil(d.contributionCount/3)):0;graph+=square(x,y,15,shades[level],i*.001,3);});
 await save(`streak-${theme}.svg`,1280,270,`<text x="42" y="43" class="title">Contribution streak</text>${graph}<text x="920" y="100" class="muted">TOTAL CONTRIBUTIONS</text><text x="920" y="130" class="title">${data.contributions}</text><text x="920" y="170" class="muted">CURRENT STREAK</text><text x="920" y="200" class="title">${data.currentStreak} days</text><text x="1080" y="170" class="muted">LONGEST STREAK</text><text x="1080" y="200" class="title">${data.longestStreak} days</text><text x="1080" y="225" class="muted">${data.longestStreakStart||'N/A'} to ${data.longestStreakEnd||'N/A'}</text>${label}`,theme);
 // Projects heading and individual cards
 await save(`projects-heading-${theme}.svg`,1280,90,`<text x="42" y="55" class="title">Selected projects</text>`,theme);
 for(let i=0;i<4;i++){const p=config.projects[i];await save(`project-${i+1}-${theme}.svg`,630,190,`<text x="28" y="42" class="title">${esc(p.name)}</text><text x="28" y="76" class="body" font-size="13">${esc(p.description)}</text><circle cx="36" cy="120" r="5" fill="${shades[3]}"/><text x="50" y="125" class="muted">${esc(p.language)}</text><text x="28" y="160" class="muted">${p.tags.map(esc).join('  ·  ')}</text>`,theme);}
 // Link cards
 for(let i=0;i<4;i++){const l=config.links[i];const icon=l.icon==='instagram'?siInstagram:l.icon==='github'?siGithub:l.icon==='linkedin'?siLinkedin:null;await save(`link-${i+1}-${theme}.svg`,300,100,`<rect x="12" y="12" width="276" height="76" rx="14" fill="${shades[0]}" stroke="${t.border}"/>${iconSvg(icon,shades[3]).replace('<svg','<svg x="34" y="37"')}<text x="82" y="59" class="body">${esc(l.label)}</text>`,theme);}
 // Footer
 let progress='';for(let i=0;i<38;i++)progress+=square(42+i*30,75,20,shades[i<28?Math.min(4,Math.floor(i/7)+1):0],i*.035,3);
 await save(`footer-${theme}.svg`,1280,140,`<text x="42" y="42" class="body">$ git push origin main</text>${progress}<text x="1240" y="125" text-anchor="end" class="muted">Everything up-to-date</text>`,theme);
}
const pic = (file,alt,w='100%')=>`<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${file}-dark.svg"><img src="profile/cards/${file}-light.svg" width="${w}" alt="${esc(alt)}"></picture>`;
let readme=`# ${config.name}\n\n${pic('header','Pixel-square portrait and profile introduction')}\n\n${pic('about','Recent activity shown as a git log')}\n\n${pic('stack','Technology stack')}\n\n<table><tr><td width="49%">\n\n${pic('stats','GitHub statistics','100%')}\n\n</td><td width="49%">\n\n${pic('languages','Programming language distribution','100%')}\n\n</td></tr></table>\n\n${pic('streak','Contribution calendar and streak')}\n\n${pic('projects-heading','Selected projects')}\n\n<table><tr>`;
for(let i=0;i<4;i++){if(i===2)readme+='</tr><tr>';const card=`<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/project-${i+1}-dark.svg"><img src="profile/cards/project-${i+1}-light.svg" width="100%" alt="${esc(config.projects[i].name)} project card"></picture>`;
readme+=`<td width="49%">${config.projects[i].url?`<a href="${esc(config.projects[i].url)}">${card}</a>`:card}</td>`;}
readme+='</tr></table>\n\n## Find me\n\n<table><tr>';
for(let i=0;i<4;i++)readme+=`<td width="23%"><a href="${esc(config.links[i].url)}"><picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/link-${i+1}-dark.svg"><img src="profile/cards/link-${i+1}-light.svg" width="100%" alt="${esc(config.links[i].label)} link"></picture></a></td>`;
readme+='</tr></table>\n\n'+pic('footer','Git push status animation')+'\n';
await writeFile(new URL('../README.md',here),readme);
console.log('Rendered light and dark SVG cards and README.md.');
if(sample)console.log('Sample data labels are included on statistics, languages and streak cards.');
