// Motor de menus: categoria exclusiva, busca de ambientes e estado acessível.
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function criarMenu({doc=document}={}){
 const $=s=>doc.querySelector(s),nav=$('#menuFerramentas'),rooms=$('#lista'),search=$('#buscaComodo'),list=$('#listaComodos');
 const tabs=[...doc.querySelectorAll('[data-acao="menu-categoria"]')],groups=[...nav.querySelectorAll('[data-menu-group]')];let current=null,lastMarkup=null;
 function filtrar(){const term=norm(search.value);for(const b of list.querySelectorAll('button.item'))b.hidden=!!term&&!norm(b.textContent).includes(term);for(const g of list.querySelectorAll('.room-group'))g.hidden=![...g.querySelectorAll('button.item')].some(b=>!b.hidden);const empty=$('#semComodos');if(empty)empty.hidden=[...list.querySelectorAll('button.item')].some(b=>!b.hidden);}
 function sync(){rooms.hidden=current!=='comodos';nav.hidden=!current||current==='comodos';for(const g of groups)g.hidden=g.dataset.menuGroup!==current;for(const t of tabs){const on=t.dataset.id===current;t.classList.toggle('ativo',on);t.setAttribute('aria-expanded',String(on));}}
 function close(){if(!current)return false;current=null;sync();return true;}
 function toggle(id){if(!tabs.some(t=>t.dataset.id===id))return false;current=current===id?null:id;if(current==='comodos'){search.value='';filtrar();}sync();return !!current;}
 search.addEventListener('input',filtrar);
 return {close,toggle,renderRooms(markup){if(lastMarkup===markup)return;lastMarkup=markup;list.innerHTML=markup;filtrar();},get current(){return current;},contains(node){return !!node.closest('#topo,#menuFerramentas,#lista');},isAction(node){return !!node.closest('#menuFerramentas,#lista');}};
}