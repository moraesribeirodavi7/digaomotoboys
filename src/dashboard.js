import {getUser,logout} from "@netlify/identity";
const $=id=>document.getElementById(id);
const money=value=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(value);
const safe=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const fee=km=>5+Math.max(0,Number(km)-5);
const labels={pending:"Pendente",on_route:"Em rota",completed:"Concluída",cancelled:"Cancelada"};
let profile,deliveries=[],couriers=[];
async function api(url,options={}){
 const response=await fetch(url,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})},credentials:"same-origin"});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||"Não foi possível concluir a operação.");
 return data;
}
function notify(text,error=false){
 const el=$("notice");el.textContent=text;el.dataset.kind=error?"error":"success";el.hidden=false;
 window.clearTimeout(notify.timer);notify.timer=window.setTimeout(()=>{el.hidden=true;},4500);
}
function render(){
 const company=profile.role==="empresa";
 $("welcome").textContent="Olá, "+profile.name;
 $("profile-name").textContent=profile.name;
 $("profile-role").textContent=company?"Painel da empresa":"Área do motoboy";
 $("profile-avatar").textContent=profile.name.split(" ").map(x=>x[0]).slice(0,2).join("").toUpperCase();
 $("create-card").hidden=!company;$("couriers-card").hidden=!company;
 const active=deliveries.filter(d=>["pending","on_route"].includes(d.status)).length;
 const completed=deliveries.filter(d=>d.status==="completed");
 const totalFees=completed.reduce((sum,d)=>sum+fee(d.distance_km),0);
 $("stat-total").textContent=deliveries.length;$("stat-active").textContent=active;
 $("stat-completed").textContent=completed.length;$("stat-value").textContent=money(totalFees);
 $("delivery-list").innerHTML=deliveries.length?deliveries.map(d=>{
  let actions=company
   ? '<select class="status-select" data-id="'+safe(d.id)+'" aria-label="Alterar status">'+Object.entries(labels).map(([key,label])=>'<option value="'+key+'" '+(d.status===key?"selected":"")+'>'+label+'</option>').join("")+'</select>'
   : (d.status==="pending"?'<button class="small-action" data-status="on_route" data-id="'+safe(d.id)+'">Iniciar rota</button>':d.status==="on_route"?'<button class="small-action" data-status="completed" data-id="'+safe(d.id)+'">Concluir</button>':'<span class="status-tag">'+labels[d.status]+'</span>');
  return '<article class="delivery-row"><div class="delivery-main"><span class="delivery-id">#'+safe(d.id.slice(0,8).toUpperCase())+'</span><strong>'+safe(d.customer_name)+'</strong><span>'+safe(d.destination)+'</span><small>'+Number(d.distance_km).toLocaleString("pt-BR")+' km · '+(company?"Motoboy: "+safe(d.courier_name||"Não atribuído"):"Pedido da empresa")+'</small></div><div class="delivery-side"><b>'+money(fee(d.distance_km))+'</b>'+actions+'</div></article>';
 }).join(""):'<div class="empty-state">Nenhuma entrega por aqui ainda.</div>';
 $("courier-list").innerHTML=couriers.length?couriers.map(c=>'<div class="courier-line"><span class="avatar">'+safe(c.name.split(" ").map(x=>x[0]).slice(0,2).join(""))+'</span><strong>'+safe(c.name)+'</strong><span class="online-dot">Cadastrado</span></div>').join(""):'<div class="empty-state">Ainda não há motoboys cadastrados.</div>';
 $("courier-select").innerHTML='<option value="">A definir depois</option>'+couriers.map(c=>'<option value="'+safe(c.id)+'">'+safe(c.name)+'</option>').join("");
}
async function refresh(){deliveries=await api("/api/deliveries");if(profile.role==="empresa")couriers=await api("/api/couriers");render();}
$("logout").addEventListener("click",async()=>{await logout();window.location.replace("/");});
$("delivery-form").addEventListener("submit",async event=>{
 event.preventDefault();const button=event.currentTarget.querySelector("button[type=submit]");button.disabled=true;
 try{
  await api("/api/deliveries",{method:"POST",body:JSON.stringify({customer_name:$("customer").value.trim(),destination:$("destination").value.trim(),distance_km:Number($("distance").value),courier_id:$("courier-select").value||null})});
  event.currentTarget.reset();await refresh();notify("Pedido salvo no sistema.");
 }catch(error){notify(error.message,true);}finally{button.disabled=false;}
});
$("delivery-list").addEventListener("change",async event=>{
 if(!event.target.matches(".status-select"))return;
 try{await api("/api/deliveries/"+encodeURIComponent(event.target.dataset.id),{method:"PATCH",body:JSON.stringify({status:event.target.value})});await refresh();notify("Status atualizado.");}
 catch(error){notify(error.message,true);}
});
$("delivery-list").addEventListener("click",async event=>{
 const button=event.target.closest("[data-status]");if(!button)return;
 try{await api("/api/deliveries/"+encodeURIComponent(button.dataset.id),{method:"PATCH",body:JSON.stringify({status:button.dataset.status})});await refresh();notify("Entrega atualizada.");}
 catch(error){notify(error.message,true);}
});
async function start(){
 try{const user=await getUser();if(!user)return window.location.replace("/");profile=await api("/api/me");await refresh();}
 catch(error){notify(error.message,true);if(error.message.toLowerCase().includes("login"))window.location.replace("/");}
}
start();