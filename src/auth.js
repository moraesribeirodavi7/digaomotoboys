import {signup,login,logout,getUser,handleAuthCallback,requestPasswordRecovery,updateUser} from "@netlify/identity";

const $ = id => document.getElementById(id);
const message = (value,error=false) => {
  const el=$("auth-message");
  if(!el)return;
  el.textContent=value;
  el.dataset.kind=error?"error":"success";
  el.hidden=!value;
};
const show = id => {
  ["login-panel","register-panel","forgot-panel","reset-panel"].forEach(key=>{
    const el=$(key);
    if(el)el.hidden=key!==id;
  });
  message("");
};
const errorText = error => {
  const detail=String(error?.message||"").toLowerCase();
  if(!navigator.onLine) return "Sem conexão com a internet. Verifique sua conexão e tente novamente.";
  if(detail.includes("confirm") || detail.includes("not confirmed"))
    return "Confirme seu e-mail pelo link enviado antes de entrar.";
  if(detail.includes("invalid") || detail.includes("password") || detail.includes("credentials"))
    return "E-mail ou senha não conferem. Verifique os dados e tente novamente.";
  if(detail.includes("fetch") || detail.includes("network"))
    return "Não foi possível conectar ao serviço de login. Tente novamente em instantes.";
  return "Não foi possível entrar. Confira se o acesso da plataforma está ativado no Netlify e tente novamente.";
};

async function start(){
  try{
    const callback=await handleAuthCallback();
    if(callback?.type==="recovery"){show("reset-panel");return;}
    if(callback?.type==="confirmation")message("E-mail confirmado. Agora entre com sua conta.");
    const user=await getUser();
    if(user)window.location.replace("/dashboard.html");
  }catch(error){
    console.error("Falha ao processar retorno de autenticação:",error);
    message("Não foi possível validar este link. Solicite um novo e-mail e tente novamente.",true);
  }
}

$("show-register")?.addEventListener("click",()=>show("register-panel"));
$("show-login")?.addEventListener("click",()=>show("login-panel"));
$("show-forgot")?.addEventListener("click",()=>show("forgot-panel"));
$("back-login")?.addEventListener("click",()=>show("login-panel"));

$("login-form")?.addEventListener("submit",async event=>{
  event.preventDefault();
  const button=event.currentTarget.querySelector('button[type="submit"]');
  button.disabled=true;
  message("Verificando seu acesso...");
  try{
    await login($("login-email").value.trim(),$("login-password").value);
    window.location.assign("/dashboard.html");
  }catch(error){
    console.error("Falha no login Digao Motoboys:",error);
    message(errorText(error),true);
  }finally{
    button.disabled=false;
  }
});

$("register-form")?.addEventListener("submit",async event=>{
  event.preventDefault();
  const button=event.currentTarget.querySelector('button[type="submit"]');
  const password=$("register-password").value;
  if(password.length<12){message("Crie uma senha com pelo menos 12 caracteres.",true);return;}
  button.disabled=true;
  message("Criando sua conta...");
  try{
    await signup($("register-email").value.trim(),password,{
      full_name:$("register-name").value.trim(),
      account_type:$("register-role").value
    });
    show("login-panel");
    message("Cadastro recebido. Confira seu e-mail para confirmar a conta antes do primeiro acesso.");
  }catch(error){
    console.error("Falha no cadastro Digao Motoboys:",error);
    message(errorText(error),true);
  }finally{
    button.disabled=false;
  }
});

$("forgot-form")?.addEventListener("submit",async event=>{
  event.preventDefault();
  const button=event.currentTarget.querySelector('button[type="submit"]');
  button.disabled=true;
  try{
    await requestPasswordRecovery($("forgot-email").value.trim());
    message("Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.");
  }catch(error){
    console.error("Falha ao solicitar recuperação de senha:",error);
    message("Não foi possível enviar o link agora. Confira a conexão e tente novamente.",true);
  }finally{button.disabled=false;}
});

$("reset-form")?.addEventListener("submit",async event=>{
  event.preventDefault();
  const button=event.currentTarget.querySelector('button[type="submit"]');
  const password=$("reset-password").value;
  if(password.length<12){message("A nova senha precisa ter pelo menos 12 caracteres.",true);return;}
  button.disabled=true;
  try{
    await updateUser({password});
    message("Senha atualizada. Você já pode continuar.");
    window.location.assign("/dashboard.html");
  }catch(error){
    console.error("Falha ao atualizar senha:",error);
    message("Não foi possível atualizar a senha. Solicite um novo link de recuperação.",true);
  }finally{button.disabled=false;}
});

start();
