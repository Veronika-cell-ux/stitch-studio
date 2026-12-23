
const CATS = [
  'Одежда',
  'Сумки и аксессуары',
  'Домашний текстиль',
  'Нашивки и шевроны'
];

const demo = [
  {
    name: 'Сумка с вышивкой',
    category: 'Сумки и аксессуары',
    description: 'Вместительная повседневная сумка с аккуратной машинной вышивкой.',
    price: 35,
    image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85'
  },
  {
    name: 'Свитшот с вышивкой',
    category: 'Одежда',
    description: 'Мягкий свитшот с лаконичным вышитым мотивом.',
    price: 58,
    image_url: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85'
  },
  {
    name: 'Декоративная наволочка',
    category: 'Домашний текстиль',
    description: 'Текстильный акцент для уютного интерьера.',
    price: 29,
    image_url: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=900&q=85'
  },
  {
    name: 'Набор нашивок',
    category: 'Нашивки и шевроны',
    description: 'Декоративные нашивки с машинной вышивкой.',
    price: 14,
    image_url: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=900&q=85'
  }
];

let supabaseClient = null;
let products = [];
let activeCategory = 'all';

const $ = selector => document.querySelector(selector);

function configured() {
  return window.STITCH_SUPABASE_URL?.startsWith('https://') &&
    window.STITCH_SUPABASE_ANON_KEY?.startsWith('sb_publishable_');
}

// ЗАПУСК САЙТА
async function init() {
  $('#year').textContent = new Date().getFullYear();

  if (!configured()) {
    products = demo.map((p, i) => ({ ...p, id: 'demo' + i }));
    $('#catalog-status').textContent =
      'Демонстрационный каталог. Для загрузки товаров из вашей базы заполните config.js.';
    render();

    $('#reviews-status').textContent =
      'Отзывы доступны после подключения Supabase.';
    return;
  }

  try {
    supabaseClient = window.supabase.createClient(
      window.STITCH_SUPABASE_URL,
      window.STITCH_SUPABASE_ANON_KEY
    );

    await loadProducts();
    await loadReviews();

  } catch (error) {
    console.error(error);
    $('#catalog-status').textContent =
      'Не удалось подключиться к каталогу. Проверьте настройки подключения.';
    $('#reviews-status').textContent =
      'Не удалось загрузить отзывы.';
  }
}

// ЗАГРУЗКА ТОВАРОВ
async function loadProducts() {
  const { data, error } = await supabaseClient
    .from('products')
    .select('*')
    .order('sort_order')
    .order('created_at', { ascending: false });

  if (error) {
    console.error(error);
    $('#catalog-status').textContent =
      'Ошибка загрузки каталога. Проверьте настройки Supabase.';
    return;
  }

  products = data || [];

  $('#catalog-status').textContent = products.length
    ? ''
    : 'Пока товаров нет. Скоро здесь появится коллекция STITCH STUDIO.';

  render();
}

// ОТОБРАЖЕНИЕ ТОВАРОВ
function render() {
  const q = $('#search').value.trim().toLowerCase();

  const shown = products.filter(p =>
    (activeCategory === 'all' || p.category === activeCategory) &&
    (!q || `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(q))
  );

  $('#product-grid').innerHTML = '';

  if (!shown.length) {
    $('#product-grid').innerHTML =
      '<p class="empty">Ничего не найдено.</p>';
    return;
  }

  shown.forEach(p => {
    const card = document.createElement('article');
    card.className = 'product-card';

    const wrap = document.createElement('div');
    wrap.className = 'product-image-wrap';

    const img = document.createElement('img');
    img.src = p.image_url || '';
    img.alt = p.name;
    img.loading = 'lazy';
    wrap.append(img);

    if (p.is_available === false) {
      const tag = document.createElement('span');
      tag.className = 'product-tag';
      tag.textContent = 'НЕТ В НАЛИЧИИ';
      wrap.append(tag);
    }

    const meta = document.createElement('div');
    meta.className = 'product-meta';

    const name = document.createElement('span');
    name.className = 'product-name';
    name.textContent = p.name;

    const price = document.createElement('span');
    price.className = 'product-price';
    price.textContent = money(p.price);

    meta.append(name, price);

    const cat = document.createElement('div');
    cat.className = 'product-category';
    cat.textContent = p.category;

    card.append(wrap, meta, cat);
    card.addEventListener('click', () => openProduct(p));

    $('#product-grid').append(card);
  });
}

// ФОРМАТ ЦЕНЫ
function money(v) {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2
  }).format(Number(v) || 0);
}


// ОКНО ТОВАРА
function openProduct(p) {
  $('#modal-image').src = p.image_url || '';
  $('#modal-image').alt = p.name;
  $('#modal-category').textContent = p.category;
  $('#modal-name').textContent = p.name;
  $('#modal-description').textContent = p.description || '';
  $('#modal-price').textContent = money(p.price);

  $('#product-modal').classList.add('open');
  $('#product-modal').setAttribute('aria-hidden', 'false');

  // Загружаем отзывы именно этого товара
  loadProductReviews(p.id);
}

function closeProduct() {
  $('#product-modal').classList.remove('open');
  $('#product-modal').setAttribute('aria-hidden', 'true');
}
// ID открытого товара
let activeReviewProductId = null;

// ЗАГРУЗКА ОТЗЫВОВ КОНКРЕТНОГО ТОВАРА
async function loadProductReviews(productId) {
  activeReviewProductId = productId;

  const list = $('#product-reviews-list');
  list.innerHTML = 'Загрузка отзывов...';

  const { data, error } = await supabaseClient
    .from('reviews')
    .select('*')
    .eq('product_id', productId)
    .eq('status', 'approved')
    .eq('purchase_verified', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Ошибка загрузки отзывов:', error);
    list.textContent = 'Не удалось загрузить отзывы.';
    return;
  }

  list.innerHTML = '';

  if (!data || data.length === 0) {
    list.textContent = 'Пока отзывов об этом товаре нет.';
    return;
  }

  data.forEach(review => {
    const card = document.createElement('article');
    card.className = 'product-review-card';

    const name = document.createElement('strong');
    name.textContent = review.name;

    const stars = document.createElement('div');
    stars.className = 'review-stars';
    stars.textContent =
      '★'.repeat(review.rating) +
      '☆'.repeat(5 - review.rating);

    const text = document.createElement('p');
    text.textContent = review.text;

    card.append(name, stars, text);

if (review.image_url) {
  const image = document.createElement('img');
  image.className = 'product-review-image';
  image.src = review.image_url;
  image.alt = 'Фотография товара из отзыва';
  image.loading = 'lazy';
  card.append(image);
}

    list.append(card);
  });
}

// ЗАГРУЗКА ОДОБРЕННЫХ ОТЗЫВОВ
async function loadReviews() {
  const { data, error } = await supabaseClient
    .from('reviews')
    .select('*')
    .eq('status', 'approved')
    .eq('purchase_verified', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Ошибка загрузки отзывов:', error);
    $('#reviews-status').textContent =
      'Не удалось загрузить отзывы. Попробуйте позже.';
    return;
  }

  const grid = $('#reviews-grid');
  grid.innerHTML = '';

  if (!data || data.length === 0) {
    $('#reviews-status').textContent =
      'Пока опубликованных отзывов нет. Будьте первым покупателем, который поделится впечатлениями!';
    return;
  }

  $('#reviews-status').textContent = '';

  data.forEach(review => {
    const card = document.createElement('article');
    card.className = 'review-card';

    if (review.image_url) {
      const image = document.createElement('img');
      image.src = review.image_url;
      image.alt = 'Фотография изделия из отзыва';
      image.loading = 'lazy';
      card.append(image);
    }

    const name = document.createElement('div');
    name.className = 'review-card-name';
    name.textContent = review.name;

    const stars = document.createElement('div');
    stars.className = 'review-stars';
    stars.textContent =
      '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);

    const product = document.createElement('div');
    product.className = 'review-card-product';
    product.textContent = 'Изделие: ' + review.product_name;

    const text = document.createElement('p');
    text.className = 'review-card-text';
    text.textContent = review.text;

    const verified = document.createElement('span');
    verified.className = 'review-verified';
    verified.textContent = '✓ Покупка подтверждена';

    card.append(name, stars, product, text, verified);
    grid.append(card);
  });
}


// ОТПРАВКА ОТЗЫВА
$('#review-form').addEventListener('submit', async function (event) {
  event.preventDefault();

  const status = $('#review-form-status');
  const button = $('.review-submit');
  const file = $('#review-photo').files[0];

  if (!supabaseClient) {
    status.textContent = 'Нет подключения к базе данных. Попробуйте позже.';
    return;
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (file && !allowedTypes.includes(file.type)) {
    status.textContent = 'Можно загрузить только JPG, PNG или WEBP.';
    return;
  }

  if (file && file.size > 5 * 1024 * 1024) {
    status.textContent = 'Размер фотографии не должен превышать 5 МБ.';
    return;
  }

  const name = $('#review-name').value.trim();
  const product = $('#review-product').value.trim();
  const rating = Number($('#review-rating').value);
  const reviewText = $('#review-text').value.trim();

  if (!name || !product || !reviewText || rating < 1 || rating > 5) {
    status.textContent = 'Заполните все поля формы.';
    return;
  }

  button.disabled = true;
  status.textContent = 'Отправляем отзыв...';

  try {
    let imageUrl = null;

    if (file) {
      const extension = file.name.split('.').pop().toLowerCase();
      const filePath = Date.now() + '-' + crypto.randomUUID() + '.' + extension;

      const { error: uploadError } = await supabaseClient
        .storage
        .from('review-images')
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: imageData } = supabaseClient
        .storage
        .from('review-images')
        .getPublicUrl(filePath);

      imageUrl = imageData.publicUrl;
    }

    const { error: insertError } = await supabaseClient
      .from('reviews')
      .insert({
        name: name,
        product_name: product,
        rating: rating,
        text: reviewText,
        image_url: imageUrl,
        status: 'pending',
        purchase_verified: false
      });

    if (insertError) throw insertError;

    status.textContent =
      'Спасибо! Отзыв отправлен и появится на сайте после проверки покупки и модерации.';

    $('#review-form').reset();

  } catch (error) {
    console.error('Ошибка отправки отзыва:', error);
    status.textContent =
      'Не удалось отправить отзыв. Проверьте подключение и попробуйте ещё раз.';
  } finally {
    button.disabled = false;
  }
});



// ОТПРАВКА ОТЗЫВА КОНКРЕТНОМУ ТОВАРУ
$('#product-review-form').addEventListener('submit', async function(event) {
  event.preventDefault();

  const form = this;
  const status = $('#product-review-status');
  const button = form.querySelector('button[type="submit"]');
  const file = $('#product-review-photo').files[0];

  if (!supabaseClient || !activeReviewProductId) {
    status.textContent = 'Не удалось определить товар или подключиться к базе.';
    return;
  }

  const name = $('#product-review-name').value.trim();
  const rating = Number($('#product-review-rating').value);
  const reviewText = $('#product-review-text').value.trim();

  if (!name || !reviewText || rating < 1 || rating > 5) {
    status.textContent = 'Заполните имя и текст отзыва, выберите оценку.';
    return;
  }

  // Проверяем фотографию только если она добавлена
  if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    status.textContent = 'Выберите JPG, PNG или WEBP.';
    return;
  }

  if (file && file.size > 5 * 1024 * 1024) {
    status.textContent = 'Фотография должна быть не больше 5 МБ.';
    return;
  }

  button.disabled = true;
  status.textContent = 'Отправляем отзыв...';

  try {
    let imageUrl = null;

    // Загружаем фотографию только если она выбрана
    if (file) {
      const extension = file.name.split('.').pop().toLowerCase();
      const filePath = Date.now() + '-' +
        crypto.randomUUID() + '.' + extension;

      const { error: uploadError } = await supabaseClient
        .storage
        .from('review-images')
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: imageData } = supabaseClient
        .storage
        .from('review-images')
        .getPublicUrl(filePath);

      imageUrl = imageData.publicUrl;
    }

    // Сохраняем отзыв
    const { error: insertError } = await supabaseClient
      .from('reviews')
      .insert({
        product_id: activeReviewProductId,
        name: name,
        product_name: $('#modal-name').textContent,
        rating: rating,
        text: reviewText,
        image_url: imageUrl,
        status: 'pending',
        purchase_verified: false
      });

    if (insertError) throw insertError;

    status.textContent =
      'Спасибо! Отзыв отправлен администратору на проверку.';

    form.reset();

  } catch (error) {
    console.error('Ошибка отправки отзыва:', error);
    status.textContent = 'Не удалось отправить отзыв. Попробуйте ещё раз.';
  } finally {
    button.disabled = false;
  }
});

// ФИЛЬТРЫ КАТАЛОГА
$('#filters').addEventListener('click', e => {
  const b = e.target.closest('button[data-cat]');
  if (!b) return;

  activeCategory = b.dataset.cat;

  document.querySelectorAll('.filter').forEach(x => {
    x.classList.toggle('active', x === b);
  });

  render();
});

// ПОИСК И ЗАКРЫТИЕ ОКНА ТОВАРА
$('#search').addEventListener('input', render);
$('#modal-close').addEventListener('click', closeProduct);

$('#product-modal').addEventListener('click', e => {
  if (e.target.id === 'product-modal') closeProduct();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeProduct();
});

// ЗАПУСК
init();
