'use strict';
document.documentElement.classList.add('js');
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const cards=$$('.session-card'),groups=$$('.session-unit');
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
const rawSaved=read('ao-saved',[]);
const saved=new Set(Array.isArray(rawSaved)?rawSaved.filter(n=>Number.isInteger(n)&&n>=1&&n<=121):[]);
let filter='all',onlyResources=false,onlySaved=false,toastTimer;
const search=$('#buscar');
function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('#toast').hidden=true;},2400);}
function syncSaved(){
 $('#saved-count').textContent=saved.size;
 for(const b of $$('[data-save]')){const active=saved.has(+b.dataset.save);b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',(active?'Quitar de guardados la sesión ':'Guardar sesión ')+b.dataset.save);b.title=active?'Quitar de guardados':'Guardar sesión';}
}
for(const g of groups){
 const list=[...g.querySelectorAll('.session-card')],button=g.querySelector('[data-more]');
 list.slice(6).forEach(c=>c.classList.add('extra'));
 if(list.length>6){button.hidden=false;button.textContent='Ver las '+list.length+' sesiones ↓';}
 button.addEventListener('click',()=>{const expanded=button.getAttribute('aria-expanded')!=='true';list.slice(6).forEach(c=>c.classList.toggle('expanded',expanded));button.setAttribute('aria-expanded',String(expanded));button.textContent=expanded?'Ver menos sesiones ↑':'Ver las '+list.length+' sesiones ↓';});
}
function applyFilters(){
 const query=norm(search.value.trim());
 const active=!!query||filter!=='all'||onlyResources||onlySaved;
 let total=0;
 for(const group of groups){
  let visible=0;
  for(const card of group.querySelectorAll('.session-card')){
   const unitOK=filter==='all'||filter===card.dataset.unit||(filter==='creative'&&['ut5','ut6'].includes(card.dataset.unit));
   const queryOK=!query||(/^\d+$/.test(query)?+card.dataset.number===+query:norm(card.textContent).includes(query));
   const show=unitOK&&queryOK&&(!onlyResources||card.dataset.hasresources==='true')&&(!onlySaved||saved.has(+card.dataset.number));
   card.hidden=!show;card.classList.toggle('filter-match',active&&show);
   if(show)visible++;
  }
  group.hidden=visible===0;
  if(active)group.open=visible>0;
  group.querySelector('[data-more]').hidden=active||group.querySelectorAll('.extra').length===0;
  total+=visible;
 }
 $('#estado').textContent=total+' '+(total===1?'sesión':'sesiones')+(active?(total===1?' encontrada':' encontradas'):' · elige una unidad para empezar');
 $('#empty').hidden=total>0;$('#clear').hidden=!active;
 $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
 $('#resources-only').setAttribute('aria-pressed',String(onlyResources));
 $('#saved-only').setAttribute('aria-pressed',String(onlySaved));
}
function reset(){filter='all';onlyResources=false;onlySaved=false;search.value='';applyFilters();}
search.addEventListener('input',applyFilters);
for(const b of $$('[data-filter]'))b.addEventListener('click',()=>{filter=b.dataset.filter;applyFilters();});
$('#resources-only').addEventListener('click',()=>{onlyResources=!onlyResources;applyFilters();});
$('#saved-only').addEventListener('click',()=>{onlySaved=!onlySaved;applyFilters();});
$('#nav-saved').addEventListener('click',()=>{reset();onlySaved=true;applyFilters();});
$('#clear').addEventListener('click',reset);$('#empty-reset').addEventListener('click',reset);
for(const b of $$('[data-save]'))b.addEventListener('click',()=>{
 const n=+b.dataset.save;if(saved.has(n))saved.delete(n);else saved.add(n);
 const persisted=write('ao-saved',[...saved]);syncSaved();
 toast(saved.has(n)?(persisted?'Sesión '+n+' guardada en este navegador':'Sesión '+n+' guardada para esta visita'):'Sesión '+n+' eliminada de guardados');
 if(onlySaved)applyFilters();
});
const resume=read('ao-last',null);
if(Number.isInteger(resume)&&resume>=1&&resume<=121){$('#continue').href='#sesion-'+resume;$('#continue').innerHTML='Volver a la sesión '+resume+' <span aria-hidden="true">→</span>';}
for(const a of $$('[data-visit]'))a.addEventListener('click',()=>write('ao-last',+a.dataset.visit));
function showTarget(){
 const id=location.hash.slice(1);const target=document.getElementById(id);if(!target)return;
 if(target.classList.contains('session-card')){
  reset();target.classList.add('expanded');const unit=target.closest('.session-unit');unit.open=true;
  const resources=target.querySelector('.resource-list');if(resources)resources.open=true;
  write('ao-last',+target.dataset.number);
 }else if(target.classList.contains('session-unit')){reset();target.open=true;}
 else return;
 requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
}
window.addEventListener('hashchange',showTarget);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let paused=read('ao-motion',reduced);if(typeof paused!=='boolean')paused=reduced;
function syncMotion(){document.documentElement.classList.toggle('motion-paused',paused);const b=$('#motion');b.setAttribute('aria-pressed',String(paused));b.innerHTML='<span aria-hidden="true">'+(paused?'▶':'Ⅱ')+'</span><span>'+(paused?'Activar animaciones':'Pausar animaciones')+'</span>';}
$('#motion').addEventListener('click',()=>{paused=!paused;write('ao-motion',paused);syncMotion();});
syncMotion();syncSaved();applyFilters();showTarget();
