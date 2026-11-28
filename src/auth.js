import {signup,login,logout,getUser,handleAuthCallback,requestPasswordRecovery,updateUser} from "@netlify/identity";
const $ = id => document.getElementById(id);
const message = (value,error=false) => {
  const el=$("auth-message"); if(!el)return;
  el.textContent=value; el.dataset.kind=error?"error":"success"; el.hidden=!value;
};
const show = id => {
  ["login-panel","register-panel","forgot-panel","reset-panel"].forEach(key=>{
    const el=$(key); if(el)el.hidden=key!==id;
  });
  message("");
};
async function start(){
  try{
    const callback=await handleAuthCallback();
    if(callback?.type==="recovery"){show("reset-panel");return;}
    if(callback?.type==="confirmation")message("E-mail confirmado. Agora entre com sua conta.");
    const user=await getUser(); if(user)window.location.replace("/dashboard.html");
  }catch{message("Não foi possível validar o link. Peça um novo e-mail e tente novamente.",true);}
}
$("show-register")?.addEventListener("click",()=>show("register-panel"));
$("show-login")?.addEventListener("click",()=>show("login-panel"));
$("show-forgot")?.addEventListener("click",()=>show("forgot-panel"));
$("back-login")?.addEventListener("click",()=>show("login-panel"));
$("login-form")?.addEventListener("submit",async event=>{
  event.preventDefault(); const button=event.currentTarget.querySelector("button[type=submit]");button.disabled=true;
  try{await login($("login-email").value.trim(),$("login-password").value);window.location.assign("/dashboard.html");}
  catch{message("E-mail ou senha inválidos, ou e-mail ainda não confirmado.",true);}
  finally{button.disabled=false;}
});
$("register-form")?.addEventListener("submit",async event=>{
  event.preventDefault();const button=event.currentTarget.querySelector("button[type=submit]");
  const password=$("register-password").value;
  if(password.length<12){message("Crie uma senha com pelo menos 12 caracteres.",true);return;}
  button.disabled=true;
  try{
    await signup($("register-email").value.trim(),password,{full_name:$("register-name").value.trim(),account_type:$("register-role").value});
    show("login-panel");message("Cadastro realizado. Confira seu e-mail para confirmar a conta.");
  }catch(error){message(error?.message||"Não foi possível criar a conta. Confira os dados.",true);}
  finally{button.disabled=false;}
});
$("forgot-form")?.addEventListener("submit",async event=>{
  event.preventDefault();
  try{await requestPasswordRecovery($("forgot-email").value.trim());message("Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.");}
  catch{message("Não foi possível enviar o link agora. Tente novamente mais tarde.",true);}
});
$("reset-form")?.addEventListener("submit",async event=>{
  event.preventDefault();const password=$("reset-password").value;
  if(password.length<12){message("A nova senha precisa ter pelo menos 12 caracteres.",true);return;}
  try{await updateUser({password});message("Senha atualizada. Você já pode continuar.");window.location.assign("/dashboard.html");}
  catch{message("Não foi possível atualizar a senha. Solicite um novo link.",true);}
});
start();