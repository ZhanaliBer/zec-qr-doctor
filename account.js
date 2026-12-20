/* Account UI only; the QR scanner neither sends nor stores any payment data. */
(() => {
  'use strict';
  const config=globalThis.qrDoctorAuthConfig;
  const byId=id=>document.getElementById(id);
  const pane=byId('account'), form=byId('account-form'), email=byId('account-email');
  const pass=byId('account-password'), state=byId('account-status'), active=byId('account-active');
  const hint=byId('account-hint'), out=byId('account-logout'), demo=byId('try-demo');
  const toolbar=byId('demo-toolbar'), demoText=byId('demo-status');
  const action=byId('account-submit'), mode=byId('account-mode');
  const set=(message,bad=false)=>{state.textContent=message;state.classList.toggle('bad',bad);};
  if(!config||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key)||!globalThis.supabase||location.protocol!=='https:')return;
  const {auth}=supabase.createClient(config.url,config.key,{auth:{flowType:'pkce',detectSessionInUrl:true}});
  let browserStorage;
  try{browserStorage=window.sessionStorage;}catch{}
  const {auth:demoAuth}=supabase.createClient(config.url,config.key,{auth:{
    persistSession:!!browserStorage,storage:browserStorage,storageKey:'qr-doctor-demo-v1',detectSessionInUrl:false,autoRefreshToken:true
  }});
  let personalSession=null, demoSession=null;
  const sayDemo=(message,bad=false)=>{demoText.textContent=message;demoText.classList.toggle('bad',bad);};
  const verifyRedirect='https://zec-qr-doctor.vercel.app/';
  const guest=()=>{
    active.hidden=true;form.hidden=false;out.hidden=true;out.textContent='Выйти';
  };
  const connected=(user)=>{
    active.textContent=user.email===config.demoEmail?'Demo Account · выполнен вход':'Выполнен вход: '+(user.email||'аккаунт QR Doctor');
    active.hidden=false;form.hidden=true;out.hidden=false;out.textContent='Выйти';
    pass.value='';set('');
  };
  const renderSessions=()=>{
    if(demoSession?.user?.is_anonymous){
      active.textContent='Demo Account · гостевая сессия';
      active.hidden=false;form.hidden=true;out.hidden=false;
      out.textContent=personalSession?.user?'Вернуться в свой аккаунт':'Выйти из демо';
      pass.value=''; set('');
    }else if(personalSession?.user){connected(personalSession.user);}
    else{guest();}
  };
  const showSession=(session)=>{personalSession=session??null;renderSessions();};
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
  demo.addEventListener('click',async()=>{
    if(busy)return;
    if(demoSession?.user?.is_anonymous){sayDemo('Ты уже в демо.');return;}
    block(true);sayDemo('Открываю демо…');
    try{
      const {data,error}=await demoAuth.signInAnonymously();
      if(error)throw error;
      if(!data.session?.user?.is_anonymous)throw new Error('No anonymous session');
      demoSession=data.session;renderSessions();sayDemo('Демо открыто. Это отдельная сессия без почты и пароля.');
    }catch(error){
      const limited=error?.status===429||error?.code==='over_request_rate_limit';
      sayDemo(limited?'Слишком много попыток. Попробуй демо чуть позже.':'Не удалось открыть демо. Проверка QR по-прежнему доступна.',true);
    }finally{block(false);}
  });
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
    if(busy)return;block(true);
    if(demoSession?.user?.is_anonymous){
      sayDemo('Выхожу из демо…');
      try{
        const {error}=await demoAuth.signOut({scope:'local'});
        if(error)throw error;
        demoSession=null;renderSessions();
        sayDemo(personalSession?.user?'Ты снова в своём аккаунте.':'Ты вышел из демо.');
      }catch{sayDemo('Не удалось выйти из демо. Попробуй ещё раз.',true);}
      finally{block(false);}
      return;
    }
    set('Выхожу…');
    try{
      const {error}=await auth.signOut({scope:'local'});
      if(error)throw error;
      email.value='';changeMode(false);showSession(null);set('Ты вышел из аккаунта.');
    }catch(error){set(explain(error),true);}
    finally{block(false);}
  });
  pane.hidden=false;toolbar.hidden=false;block(true);set('Проверяю вход…');
  auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_IN'||event==='SIGNED_OUT')showSession(session);
  });
  demoAuth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_OUT'||event==='TOKEN_REFRESHED'){
      demoSession=session?.user?.is_anonymous?session:null;renderSessions();
    }
  });
  Promise.allSettled([auth.getSession(),demoAuth.getSession()]).then(([p,d])=>{
    const own=p.status==='fulfilled'?p.value:null;
    const preview=d.status==='fulfilled'?d.value?.data?.session:null;
    demoSession=preview?.user?.is_anonymous?preview:null;
    showSession(own?.data?.session);
    if(demoSession)sayDemo('Демо открыто.');
    else if(!own||own.error)set('Сессия не восстановилась. Войди ещё раз.',true);
    else if(!own.data?.session)set('');
  }).finally(()=>block(false));
})();
