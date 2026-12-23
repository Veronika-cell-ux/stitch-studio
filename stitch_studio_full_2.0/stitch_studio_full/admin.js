let db=null,currentUser=null,inventory=[];
const $=s=>document.querySelector(s);
const show=(sel,on)=>$(sel).classList.toggle('hidden',!on);
const notice=(msg,type='')=>{const n=$('#notice');n.textContent=msg;n.className='notice '+type};

function configOK(){return window.STITCH_SUPABASE_URL?.startsWith('https://')&&window.STITCH_SUPABASE_ANON_KEY?.startsWith('sb_publishable_')}
async function start(){
  if(!configOK()){notice('Проверьте config.js: нужны Project URL и Publishable key. Секретный ключ не используйте.','error');show('#login-panel',false);return}
  db=window.supabase.createClient(window.STITCH_SUPABASE_URL,window.STITCH_SUPABASE_ANON_KEY);
  const {data:{session}}=await db.auth.getSession();
  if(session)await checkAdmin(session.user);else{notice('Войдите под своим адресом электронной почты.');show('#login-panel',true)}
  db.auth.onAuthStateChange((_event,session)=>{if(session){setTimeout(()=>checkAdmin(session.user),0)}else{currentUser=null;show('#dashboard',false);show('#logout',false);show('#login-panel',true)}})
}
async function checkAdmin(user){
  currentUser=user;
  const {data,error}=await db.from('admins').select('user_id').eq('user_id',user.id).maybeSingle();
  if(error||!data){await db.auth.signOut();notice('Для этой учётной записи нет прав администратора. Проверьте таблицу admins.','error');show('#login-panel',true);return}
  show('#login-panel',false);show('#password-panel',false);show('#dashboard',true);show('#logout',true);
  notice('Вы вошли как администратор.','success');
  await loadInventory();await loadReviews();
}

// Управление товарами — существующая логика каталога.
async function loadInventory(){
  const {data,error}=await db.from('products').select('*').order('sort_order').order('created_at',{ascending:false});
  if(error){notice('Не удалось загрузить товары: '+error.message,'error');return}
  inventory=data||[];$('#product-count').textContent=inventory.length;const list=$('#inventory-list');list.innerHTML='';
  if(!inventory.length){list.innerHTML='<p class="empty-list">Товаров пока нет. Добавьте первое изделие через форму слева.</p>';return}
  inventory.forEach(p=>{
    const item=document.createElement('div');item.className='inventory-item';const img=document.createElement('img');img.src=p.image_url||'';img.alt='';
    const details=document.createElement('div');const title=document.createElement('strong');title.textContent=p.name;const meta=document.createElement('small');
    meta.textContent=p.category+' · '+new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB'}).format(Number(p.price)||0)+(p.is_available?'':' · Нет в наличии');details.append(title,meta);
    const actions=document.createElement('div');actions.className='inventory-actions';const edit=document.createElement('button');edit.textContent='Изменить';edit.onclick=()=>fillForm(p);const del=document.createElement('button');del.textContent='Удалить';del.onclick=()=>deleteProduct(p);actions.append(edit,del);item.append(img,details,actions);list.append(item)
  })
}
function fillForm(p){$('#product-id').value=p.id;$('#product-name').value=p.name;$('#product-category').value=p.category;$('#product-description').value=p.description||'';$('#product-price').value=p.price;$('#product-available').checked=p.is_available!==false;$('#product-image').value='';$('#image-preview').src=p.image_url||'';show('#image-preview-wrap',!!p.image_url);$('#form-heading').textContent='Изменить товар';$('#save-product').innerHTML='Сохранить изменения <span>→</span>';window.scrollTo({top:0,behavior:'smooth'})}
function resetForm(){$('#product-form').reset();$('#product-id').value='';$('#product-available').checked=true;show('#image-preview-wrap',false);$('#form-heading').textContent='Добавить товар';$('#save-product').innerHTML='Сохранить товар <span>→</span>'}
async function uploadImage(file){
  if(!file)return null;if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Выберите фотографию JPG, PNG или WebP.');if(file.size>5*1024*1024)throw new Error('Файл больше 5 МБ.');
  const ext=file.name.split('.').pop().toLowerCase();const path=`${currentUser.id}/${crypto.randomUUID()}.${ext}`;
  const {error}=await db.storage.from('product-images').upload(path,file,{upsert:false,contentType:file.type});if(error)throw error;
  return db.storage.from('product-images').getPublicUrl(path).data.publicUrl
}
async function deleteProduct(p){if(!confirm(`Удалить товар «${p.name}»? Это действие нельзя отменить.`))return;const {error}=await db.from('products').delete().eq('id',p.id);if(error){notice('Не удалось удалить товар: '+error.message,'error');return}notice('Товар удалён.','success');await loadInventory()}

// Управление отзывами.
async function loadReviews(){
  const list=$('#reviews-list');list.innerHTML='<p class="empty-list">Загружаем отзывы…</p>';
  const {data,error}=await db.from('reviews').select('*').order('created_at',{ascending:false});
  if(error){list.innerHTML='';const p=document.createElement('p');p.className='empty-list';p.textContent='Не удалось загрузить отзывы: '+error.message;list.append(p);notice('Ошибка загрузки отзывов. Проверьте права доступа к таблице reviews.','error');return}
  const reviews=data||[];$('#pending-review-count').textContent=reviews.filter(r=>r.status==='pending').length;list.innerHTML='';
  if(!reviews.length){list.innerHTML='<p class="empty-list">Пока нет ни одного отзыва.</p>';return}
  reviews.forEach(renderReview)
}
function renderReview(r){
  const card=document.createElement('article');card.className='review-admin-card';
  const head=document.createElement('div');head.className='review-admin-head';
  const who=document.createElement('div');const name=document.createElement('strong');name.textContent=r.name||'Без имени';const product=document.createElement('small');product.textContent='Изделие: '+(r.product_name||'не указано');who.append(name,product);
  const status=document.createElement('span');status.className='review-status';status.textContent=r.status==='approved'?'Одобрен':r.status==='rejected'?'Отклонён':'На проверке';head.append(who,status);card.append(head);
  const stars=document.createElement('p');stars.className='review-admin-stars';stars.textContent='Оценка: '+'★'.repeat(Number(r.rating)||0)+'☆'.repeat(5-(Number(r.rating)||0));card.append(stars);
  const body=document.createElement('p');body.className='review-admin-text';body.textContent=r.text||'';card.append(body);
  if(r.image_url){const image=document.createElement('img');image.className='review-admin-image';image.src=r.image_url;image.alt='Фотография к отзыву';image.loading='lazy';card.append(image)}
  const verified=document.createElement('p');verified.className='review-verified-state';verified.textContent=r.purchase_verified?'Покупка подтверждена':'Покупка НЕ подтверждена';card.append(verified);
  const date=document.createElement('small');date.className='review-admin-date';date.textContent=r.created_at?new Date(r.created_at).toLocaleString('ru-RU'):'';card.append(date);
  const actions=document.createElement('div');actions.className='review-admin-actions';
  const verify=document.createElement('button');verify.type='button';verify.textContent=r.purchase_verified?'Снять подтверждение покупки':'Подтвердить покупку';verify.onclick=()=>setPurchaseVerified(r.id,!r.purchase_verified);
  const approve=document.createElement('button');approve.type='button';approve.textContent='Одобрить';approve.disabled=!r.purchase_verified;approve.title=r.purchase_verified?'':'Сначала подтвердите покупку';approve.onclick=()=>setReviewStatus(r.id,'approved');
  const reject=document.createElement('button');reject.type='button';reject.textContent='Отклонить';reject.onclick=()=>setReviewStatus(r.id,'rejected');
  const del=document.createElement('button');del.type='button';del.textContent='Удалить';del.className='danger-button';del.onclick=()=>deleteReview(r);actions.append(verify,approve,reject,del);card.append(actions);$('#reviews-list').append(card)
}
async function setPurchaseVerified(id,value){const {error}=await db.from('reviews').update({purchase_verified:value}).eq('id',id);if(error){notice('Не удалось изменить подтверждение: '+error.message,'error');return}notice(value?'Покупка подтверждена.':'Подтверждение покупки снято.','success');await loadReviews()}
async function setReviewStatus(id,status){const {error}=await db.from('reviews').update({status}).eq('id',id);if(error){notice('Не удалось изменить статус отзыва: '+error.message,'error');return}notice(status==='approved'?'Отзыв одобрен.':'Отзыв отклонён.','success');await loadReviews()}
async function deleteReview(r){if(!confirm('Удалить этот отзыв? Это действие нельзя отменить.'))return;const {error}=await db.from('reviews').delete().eq('id',r.id);if(error){notice('Не удалось удалить отзыв: '+error.message,'error');return}notice('Отзыв удалён.','success');await loadReviews()}

$('#login-form').addEventListener('submit',async e=>{e.preventDefault();notice('Проверяем данные…');const {error}=await db.auth.signInWithPassword({email:$('#login-email').value,password:$('#login-password').value});if(error)notice('Не удалось войти: '+error.message,'error')});
$('#forgot').addEventListener('click',async()=>{const email=$('#login-email').value.trim();if(!email){notice('Сначала укажите свой email в поле выше.','error');return}const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:location.href});notice(error?'Не удалось отправить письмо: '+error.message:'Письмо для восстановления пароля отправлено. Откройте ссылку из письма.',error?'error':'success')});
$('#password-form').addEventListener('submit',async e=>{e.preventDefault();const {error}=await db.auth.updateUser({password:$('#new-password').value});notice(error?'Не удалось обновить пароль: '+error.message:'Пароль обновлён. Теперь можно войти в панель.',error?'error':'success');if(!error)show('#password-panel',false)});
$('#logout').addEventListener('click',()=>db.auth.signOut());$('#reset-form').addEventListener('click',resetForm);
$('#product-image').addEventListener('change',()=>{const f=$('#product-image').files[0];if(f){$('#image-preview').src=URL.createObjectURL(f);show('#image-preview-wrap',true)}});
$('#product-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!currentUser)return;const btn=$('#save-product');btn.disabled=true;notice('Сохраняем товар и фотографию…');
  try{const id=$('#product-id').value;const old=inventory.find(p=>String(p.id)===String(id));let image_url=old?.image_url||'';const file=$('#product-image').files[0];if(file)image_url=await uploadImage(file);
    const record={name:$('#product-name').value.trim(),category:$('#product-category').value,description:$('#product-description').value.trim(),price:Number($('#product-price').value),image_url,is_available:$('#product-available').checked,updated_at:new Date().toISOString()};
    const result=id?await db.from('products').update(record).eq('id',id):await db.from('products').insert(record);if(result.error)throw result.error;notice('Товар сохранён.','success');resetForm();await loadInventory()
  }catch(err){notice('Ошибка сохранения: '+err.message,'error')}finally{btn.disabled=false}
});

document.querySelectorAll('[data-admin-tab]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-admin-tab]').forEach(b=>b.classList.toggle('active',b===button));
  show('#catalog-panel',button.dataset.adminTab==='catalog-panel');show('#reviews-panel',button.dataset.adminTab==='reviews-panel');
  if(button.dataset.adminTab==='reviews-panel')loadReviews()
}));
$('#refresh-reviews').addEventListener('click',loadReviews);
start();
