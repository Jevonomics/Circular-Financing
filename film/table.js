// The plain table of every deal, built first so it works even without 3D graphics.
window.TABLE = (() => {
const D=DEALS, $=i=>document.getElementById(i);
const usd=v=>v>=1?'$'+(+v.toFixed(v<10?2:1))+'B':'$'+Math.round(v*1000)+'M';
const amt=(f,s,z)=>f&&s?`${usd(f)} firm, plus up to ${usd(s)}`:f?`${usd(f)} firm`:s?`up to ${usd(s)}, not firm`:z, el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e}, un=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const src=(p,u,n)=>(u||'').split(' ; ').filter(Boolean).forEach((x,i,a)=>{const l=el('a',n+(a.length>1?' '+(i+1):''));l.href=x;l.target='_blank';l.rel='noopener';p.append(l,' ')});
D.forEach(d=>{const r=el('tr'); const h=el('th',d.s); h.scope='row'; r.append(h,el('td',d.c),el('td',d.step==5?'None found':amt(d.inF,d.inS,'Undisclosed')),el('td',amt(d.bF,d.bS,'Undisclosed')),el('td',un(d.step==5?d.bd:d.id+'. '+d.bd))); const s=el('td'); src(s,d.iu,'Money in'); src(s,d.bu,'Spending'); r.append(s); $('rows').append(r)});
$('all').textContent=`All ${D.length} deals`; $('sum').textContent=`Firm totals: $${Math.round(D.reduce((a,d)=>a+d.inF,0))}B put in and $${Math.round(D.reduce((a,d)=>a+d.bF,0))}B promised back. They cover different deals, so they can’t be compared or subtracted.`;
return {usd,amt,el,un,src};
})();
