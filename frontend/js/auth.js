const authForm = document.querySelector('#auth-form');
const authStatus = document.querySelector('#auth-status');
const isRegister = document.body.dataset.page === 'register';
readFlash(authStatus);
authForm.addEventListener('submit', async event => {
  event.preventDefault();
  clearErrors(authForm); showStatus(authStatus, '');
  const submit = authForm.querySelector('button[type=submit]');
  const fields = Object.fromEntries(new FormData(authForm));
  busy(submit,true);
  try {
    const result = await apiFetch('/auth/' + (isRegister ? 'register' : 'login'), {method:'POST',body:fields});
    if (isRegister) {
      sessionStorage.setItem('flash', JSON.stringify({message:'Pendaftaran berhasil. Silakan masuk.',type:'success'}));
      location.href = 'login.html';
    } else {
      const token = result.token || result.access_token;
      if (!token || !result.user?.role) throw new Error('Respons login tidak memuat token dan role.');
      setSession(token,result.user);
      location.href = 'index.html';
    }
  } catch (error) { fieldErrors(authForm,error.errors); showStatus(authStatus,error.message,'error'); }
  finally { busy(submit,false); }
});
