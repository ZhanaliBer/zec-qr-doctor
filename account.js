/* Account UI only; the QR scanner neither sends nor stores any payment data. */
(() => {
  'use strict';
  const config=globalThis.qrDoctorAuthConfig;
  const byId=id=>document.getElementById(id);
  const pane=byId('account'), form=byId('account-form'), email=byId('account-email');
  const pass=byId('account-password'), state=byId('account-status'), active=byId('account-active');
  const hint=byId('account-hint'), out=byId('account-logout'), demo=byId('account-demo');
  const action=byId('account-submit'), mode=byId('account-mode');
  const set=(message,bad=false)=>{state.textContent=message;state.classList.toggle('bad',bad);};
  if(!config||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key)||!globalThis.supabase||location.protocol!=='https:')return;
  const {auth}=supabase.createClient(config.url,config.key,{auth:{flowType:'pkce',detectSessionInUrl:true}});
  const verifyRedirect='https://zec-qr-doctor.vercel.app/';
  const guest=()=>{
    active.hidden=true;form.hidden=false;out.hidden=true;demo.hidden=false;
  };
  const connected=(user)=>{
    active.textContent=user.email===config.demoEmail?'Demo Account · выполнен вход':'Выполнен вход: '+(user.email||'аккаунт QR Doctor');
    active.hidden=false;form.hidden=true;out.hidden=false;demo.hidden=true;
    pass.value='';set('');
  };
  const showSession=(session)=>{if(session?.user)connected(session.user);else guest();};
  let signup=false, busy=false;
  const changeMode=(value)=>{
    signup=value;
    action.textContent=value?'Создать аккаунт':'Войти';
    mode.textContent=value?'Уже есть аккаунт? Войти':'Создать аккаунт';
    hint.hidden=!value;
    pass.autocomplete=value?'new-password':'current-password';
    if(value)pass.minLength=10;else pass.removeAttribute('minlength');
    pass.value='';
  };
  const block=(yes)=>{busy=yes; for(const node of [action,mode,out,demo])node.disabled=yes;};
  const explain=(error)=>{
    const code=error?.code;
    if(code==='email_not_confirmed')return 'Сначала подтверди почту по ссылке из письма.';
    if(code==='invalid_credentials')return 'Проверь почту и пароль.';
    if(code==='email_address_not_authorized'||code==='email_address_invalid')return 'Сейчас подтверждение доступно только для разрешённых почт команды.';
    if(code==='over_email_send_rate_limit'||code==='over_request_rate_limit')return 'Слишком много запросов. Попробуй чуть позже.';
    if(code==='weak_password')return 'Выбери более надёжный пароль длиной от 10 символов.';
    if(code==='signup_disabled')return 'Регистрация пока отключена.';
    return 'Не удалось завершить вход. Проверь подключение и попробуй снова.';
  };
  mode.addEventListener('click',()=>{if(!busy){changeMode(!signup);set('');email.focus();}});
  demo.addEventListener('click',()=>{if(!busy){changeMode(false);email.value=config.demoEmail;set('Введи пароль, выданный для Demo Account.');pass.focus();}});
  form.addEventListener('submit',async(event)=>{
    event.preventDefault();if(busy)return;
    const credentials={email:email.value.trim(),password:pass.value};
    block(true);set(signup?'Создаю аккаунт…':'Вхожу…');
    try{
      if(signup){
        const {data,error}=await auth.signUp({...credentials,options:{emailRedirectTo:verifyRedirect}});
        if(error)throw error;
        if(data.session){showSession(data.session);}
        else {changeMode(false);set('Если регистрация доступна для этой почты, придёт письмо с подтверждением.');}
      }else{
        const {data,error}=await auth.signInWithPassword(credentials);
        if(error)throw error;
        if(!data.session)throw new Error('No session');
        showSession(data.session);
      }
    }catch(error){set(explain(error),true);}
    finally{pass.value='';block(false);}
  });
  out.addEventListener('click',async()=>{
    if(busy)return;block(true);set('Выхожу…');
    try{
      const {error}=await auth.signOut({scope:'local'});
      if(error)throw error;
      email.value='';changeMode(false);guest();set('Ты вышел из аккаунта.');
    }catch(error){set(explain(error),true);}
    finally{block(false);}
  });
  pane.hidden=false;block(true);set('Проверяю вход…');
  auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_IN'||event==='SIGNED_OUT')showSession(session);
  });
  auth.getSession().then(({data,error})=>{
    showSession(data?.session);
    if(error)set('Сессия не восстановилась. Войди ещё раз.',true);
    else if(!data?.session)set('');
  }).catch(()=>{guest();set('Не удалось проверить сессию. Попробуй войти ещё раз.',true);}).finally(()=>block(false));
})();
