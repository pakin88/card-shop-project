<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import axios from 'axios';
import { useCartStore } from '../stores/cart';
import { useAuthStore } from '../stores/auth';
import { useCardGamesStore } from '../stores/cardGames';
import { useRouter, useRoute } from 'vue-router';

const cartStore = useCartStore();
const authStore = useAuthStore();
const cardGamesStore = useCardGamesStore();
const router = useRouter();
const route = useRoute();

const API_URL = 'https://card-shop-project.onrender.com';

// รายการ Banner 3 รูปเลื่อนไปมาได้ตามที่ผู้ใช้ต้องการ
const banners = [
  {
    id: 1,
    title: 'FB&TOY TRADING CARD GAME',
    subtitle: 'ร้านการ์ด จ.อุบลราชธานี Official ของทาง Kidz And Kitz ครบเครื่องทั้งการ์ดแยกใบ บ็อกซ์บูสเตอร์ เด็คพร้อมเล่น และอุปกรณ์เสริม',
    badge: 'Kidz And Kitz Official • จ.อุบลราชธานี',
    image: 'https://i.redd.it/4dxrl7dpjfgd1.jpg',
    btnText: 'เลือกดูสินค้าล่าสุด',
    highlight: 'D ไทย / D JP / Premium'
  },
  {
    id: 2,
    title: 'FB&TOY OFFICIAL CARD SHOP',
    subtitle: 'แหล่งรวมสินค้าแวนการ์ดและการ์ดเกมครบวงจร ทั้งการ์ดแยกใบ บ็อกซ์บูสเตอร์ เด็คพร้อมเล่น ครบทุก Format',
    badge: 'New Arrival & Rate JP',
    image: 'https://i.redd.it/dqhgb0wpjfgd1.jpg',
    btnText: 'เลือกซื้อการ์ด',
    highlight: 'เทียบราคา Yuyu-tei '
  },
  {
    id: 3,
    title: 'FB&TOY UBONS OFFICIAL',
    subtitle: 'รับประกันสินค้าลิขสิทธิ์แท้ แพ็คกันกระแทกอย่างดี พร้อมบริการหน้าร้าน จ.อุบลราชธานี และจัดส่งทั่วไทย',
    badge: 'จัดส่งด่วน ทั่วไทย',
    image: 'https://images4.alphacoders.com/915/thumb-1920-915490.jpg',
    btnText: 'ช้อปเลยตอนนี้',
    highlight: ''
  }
];

const currentSlide = ref(0);
const isBannerHovered = ref(false);
let slideTimer = null;

const nextSlide = () => {
  currentSlide.value = (currentSlide.value + 1) % banners.length;
};

const prevSlide = () => {
  currentSlide.value = (currentSlide.value - 1 + banners.length) % banners.length;
};

const startSlideTimer = () => {
  if (slideTimer) clearInterval(slideTimer);
  slideTimer = setInterval(() => {
    nextSlide();
  }, 5000);
};

const resetSlideTimer = () => {
  if (slideTimer) {
    clearInterval(slideTimer);
    slideTimer = null;
  }
  if (!isBannerHovered.value) {
    startSlideTimer();
  }
};

const pauseSlideTimer = () => {
  isBannerHovered.value = true;
  if (slideTimer) {
    clearInterval(slideTimer);
    slideTimer = null;
  }
};

const resumeSlideTimer = () => {
  isBannerHovered.value = false;
  resetSlideTimer();
};

const handlePrevSlide = () => {
  prevSlide();
  resetSlideTimer();
};

const handleNextSlide = () => {
  nextSlide();
  resetSlideTimer();
};

const goToSlide = (idx) => {
  currentSlide.value = idx;
  resetSlideTimer();
};

const addedProductId = ref(null);

const handleAddToCart = (product) => {
  if (!product || product.stock <= 0) return;
  cartStore.addToCart(product);
  addedProductId.value = product.id;
  setTimeout(() => {
    if (addedProductId.value === product.id) {
      addedProductId.value = null;
    }
  }, 1200);
};

const products = ref([]);
const loading = ref(true);
const error = ref(null);
const selectedProduct = ref(null);

// สถานะเช็คว่าผู้ใช้เริ่มใช้ตัวกรองหรือยัง (ถ้าเริ่มใช้แล้ว จะซ่อนแบนเนอร์ถาวรเพื่อไม่ให้เกะกะ)
const isBrowsing = ref(!!route.query.category);

const jpyToThbRate = ref(0.23);

const nonSingleTypes = [
  'บ็อกซ์ / ซองเสริม',
  'เซ็ท / เด็คพร้อมเล่น',
  'อุปกรณ์เสริม'
];

const searchQuery = ref('');
const selectedFormat = ref(route.query.category || '');
const selectedProductType = ref('');
const selectedRarity = ref('');

const currentRarityOptions = computed(() => {
  if (selectedFormat.value) {
    return cardGamesStore.getRaritiesForCategory(selectedFormat.value);
  }
  return cardGamesStore.vanguardGame.rarities;
});

const fetchExchangeRate = async () => {
  try {
    const res = await axios.get('https://open.er-api.com/v6/latest/JPY');
    if (res.data && res.data.rates && res.data.rates.THB) {
      jpyToThbRate.value = Number(res.data.rates.THB);
    }
  } catch (err) {
    jpyToThbRate.value = 0.23;
  }
};

const convertYenToThb = (yen) => {
  if (!yen) return 0;
  return Math.round(Number(yen) * jpyToThbRate.value);
};

const getYuyuteiLink = (product) => {
  if (product.yuyutei_url && product.yuyutei_url.trim() !== '') {
    return product.yuyutei_url.trim();
  }
  const keyword = product.card_code ? product.card_code.trim() : product.name.trim();
  return `https://yuyu-tei.jp/sell/vg/s/search?search_word=${encodeURIComponent(keyword)}`;
};

const getProductType = (product) => {
  if (!product.rarity || product.rarity === '-') return 'อุปกรณ์เสริม';
  if (nonSingleTypes.includes(product.rarity)) return product.rarity;
  return 'การ์ดแยกใบ';
};

const getProductRarity = (product) => {
  if (getProductType(product) !== 'การ์ดแยกใบ') return null;
  return product.rarity;
};

watch(
  () => route.query.category,
  (newCategory) => {
    if (newCategory) {
      isBrowsing.value = true;
    }
    selectedFormat.value = newCategory || '';
  }
);

watch(selectedProductType, (newType) => {
  if (newType && newType !== 'การ์ดแยกใบ') {
    selectedRarity.value = '';
  }
});

const handleFormatChange = () => {
  isBrowsing.value = true; // เมื่อกดเปลี่ยน Format ให้ซ่อนแบนเนอร์
  if (selectedFormat.value) {
    router.push({ path: '/', query: { category: selectedFormat.value } });
  } else {
    router.push({ path: '/' });
  }
};

const clearFilters = () => {
  searchQuery.value = '';
  selectedFormat.value = '';
  selectedProductType.value = '';
  selectedRarity.value = '';
  isBrowsing.value = true; // ล้างตัวกรองก็ยังคงซ่อนแบนเนอร์ไว้ เพื่อความสมูทในการดูสินค้า
  router.push({ path: '/' });
};

const fetchProducts = async () => {
  loading.value = true;
  try {
    const response = await axios.get(`${API_URL}/api/products`);
    products.value = response.data;
  } catch (err) {
    error.value = 'ไม่สามารถโหลดข้อมูลสินค้าได้: ' + err.message;
  } finally {
    loading.value = false;
  }
};

const filteredProducts = computed(() => {
  return products.value.filter((product) => {
    const prodCategory = product.category_name || product.category || '';
    const prodType = getProductType(product);
    const prodRarity = getProductRarity(product);

    let matchCategory = true;
    if (selectedFormat.value) {
      if (selectedFormat.value === 'แวนการ์ด' || selectedFormat.value === 'แวนการ์ดทั้งหมด') {
        matchCategory = prodCategory.includes('แวนการ์ด') || 
          cardGamesStore.vanguardGame.formats.includes(prodCategory);
      } else {
        const matchedGame = cardGamesStore.otherGames.find(g => g.name === selectedFormat.value);
        if (matchedGame) {
          matchCategory = prodCategory === matchedGame.name || 
            (matchedGame.formats && matchedGame.formats.includes(prodCategory));
        } else {
          matchCategory = prodCategory === selectedFormat.value;
        }
      }
    }

    const matchType = !selectedProductType.value || prodType === selectedProductType.value;
    const q = searchQuery.value.toLowerCase();
    const matchSearch = !q || 
      product.name.toLowerCase().includes(q) || 
      (product.card_code && product.card_code.toLowerCase().includes(q));
    const matchRarity = !selectedRarity.value || prodRarity === selectedRarity.value;

    return matchCategory && matchType && matchSearch && matchRarity;
  });
});

const getImageUrl = (img) => {
  if (!img) return '';
  if (img.startsWith('data:image') || img.startsWith('http')) return img;
  return `${API_URL}/uploads/${img.replace(/^\/?uploads[\/\\]/, '')}`;
};

const goToAddProduct = () => {
  router.push({ path: '/admin/products', query: { action: 'add' } });
};

const goToEditProduct = (productId) => {
  router.push({ path: '/admin/products', query: { edit: productId } });
};

const deleteProductFromHome = async (id, name) => {
  if (!confirm(`คุณต้องการลบสินค้า "${name}" ออกจากหน้าร้านใช่หรือไม่?`)) return;
  try {
    await axios.delete(`${API_URL}/api/products/${id}`, {
      headers: { Authorization: `Bearer ${authStore.token}` }
    });
    alert('ลบสินค้าสำเร็จ!');
    if (selectedProduct.value?.id === id) selectedProduct.value = null;
    fetchProducts();
  } catch (err) {
    alert(err.response?.data?.message || 'ไม่สามารถลบสินค้านี้ได้ (อาจอยู่ในใบสั่งซื้อแล้ว)');
  }
};

const scrollToProducts = () => {
  isBrowsing.value = true; // เมื่อกดปุ่ม "เลือกดูสินค้าล่าสุด" ให้ซ่อนแบนเนอร์และแสดงสินค้าเต็มจอ
  document.getElementById('latest-products')?.scrollIntoView({ behavior: 'smooth' });
};

onMounted(() => {
  fetchExchangeRate();
  fetchProducts();
  startSlideTimer();
});

onUnmounted(() => {
  if (slideTimer) clearInterval(slideTimer);
});
</script>

<template>
  <div>
    <!-- 1. Hero Banner Carousel รองรับหน้าจอมือถือและจอคอมพิวเตอร์ (เลื่อนสไลด์แบบ Smooth Slide ไม่ตัดภาพ) -->
    <div 
      v-if="!isBrowsing" 
      class="relative bg-slate-950 overflow-hidden border-b border-base-300 group select-none"
      @mouseenter="pauseSlideTimer"
      @mouseleave="resumeSlideTimer"
    >
      <!-- แถบเลื่อนภาพสไลด์แนวนอน (Slider Track) ที่เลื่อนด้วย transform translateX -->
      <div 
        class="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] w-full will-change-transform"
        :style="{ transform: `translateX(-${currentSlide * 100}%)` }"
      >
        <div 
          v-for="banner in banners" 
          :key="banner.id"
          class="w-full shrink-0 relative h-[280px] sm:h-[340px] md:h-[400px] lg:h-[440px] overflow-hidden bg-slate-950"
        >
          <!-- รูปภาพแบนเนอร์: object-top เพื่อตรึงหัวและหน้าตาตัวละครไว้ด้านบน ไม่โดนตัดขอบ -->
          <img 
            :src="banner.image" 
            :alt="banner.title"
            class="w-full h-full object-cover object-top select-none pointer-events-none transition-transform duration-700" 
          />

          <!-- Gradient Overlay บางเบาด้านล่าง เพื่อให้อ่านข้อความชัดเจนโดยไม่บดบังภาพ -->
          <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex items-end justify-center pb-12 sm:pb-16 px-11 sm:px-6">
            
            <!-- ข้อความโปร่งใส -->
            <div class="text-center px-1 sm:px-4 max-w-3xl z-10">
              <div class="mb-1.5 sm:mb-2">
                <span class="badge badge-warning text-slate-950 font-bold text-[11px] sm:text-sm px-2.5 sm:px-3 py-1 shadow-md">
                  {{ banner.badge }}
                </span>
              </div>

              <h1 class="text-lg sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight drop-shadow-lg leading-tight mb-1.5 sm:mb-2">
                {{ banner.title }}
              </h1>

              <p class="text-gray-200 text-[11px] sm:text-sm md:text-base drop-shadow leading-relaxed max-w-2xl mx-auto mb-3 sm:mb-4 line-clamp-2 sm:line-clamp-none">
                {{ banner.subtitle }}
              </p>

              <div class="flex flex-wrap justify-center gap-2 sm:gap-3">
                <button 
                  type="button"
                  @click="scrollToProducts" 
                  class="px-4 py-1.5 sm:px-5 sm:py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-950/40 border border-indigo-400/40 hover:scale-105 active:scale-95 transition-all duration-200"
                >
                  {{ banner.btnText }}
                </button>
                <button 
                  v-if="authStore.isAdmin" 
                  type="button"
                  @click="goToAddProduct" 
                  class="px-4 py-1.5 sm:px-5 sm:py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold shadow-lg shadow-black/30 hover:scale-105 active:scale-95 transition-all duration-200"
                >
                  + เพิ่มสินค้าลงหน้าร้าน
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>

      <!-- ปุ่มเลื่อนสไลด์ ย้อนกลับ (Previous) - แยก wrapper จัดกึ่งกลางไม่ให้ transform active ตีกัน -->
      <div class="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-30">
        <button 
          type="button"
          @click="handlePrevSlide" 
          class="w-8 h-8 sm:w-11 sm:h-11 rounded-full flex items-center justify-center bg-slate-950/55 backdrop-blur-md border border-white/25 text-white shadow-lg opacity-85 group-hover:opacity-100 hover:bg-white hover:text-slate-900 hover:border-white hover:scale-105 active:scale-95 transition-all duration-300 ease-out cursor-pointer focus:outline-none"
          aria-label="Previous Slide"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </div>

      <!-- ปุ่มเลื่อนสไลด์ ถัดไป (Next) - แยก wrapper จัดกึ่งกลางไม่ให้ transform active ตีกัน -->
      <div class="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-30">
        <button 
          type="button"
          @click="handleNextSlide" 
          class="w-8 h-8 sm:w-11 sm:h-11 rounded-full flex items-center justify-center bg-slate-950/55 backdrop-blur-md border border-white/25 text-white shadow-lg opacity-85 group-hover:opacity-100 hover:bg-white hover:text-slate-900 hover:border-white hover:scale-105 active:scale-95 transition-all duration-300 ease-out cursor-pointer focus:outline-none"
          aria-label="Next Slide"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <!-- จุดบอกตำแหน่งสไลด์ (Dots Indicator) -->
      <div class="absolute bottom-7 sm:bottom-8 left-0 right-0 z-20 flex justify-center gap-2">
        <button 
          v-for="(banner, idx) in banners" 
          :key="banner.id"
          type="button"
          @click="goToSlide(idx)"
          class="h-1.5 sm:h-2 rounded-full transition-all duration-300 ease-out focus:outline-none cursor-pointer"
          :class="currentSlide === idx ? 'w-7 sm:w-9 bg-indigo-400 shadow-sm' : 'w-2 sm:w-2.5 bg-white/50 hover:bg-white/85'"
          :aria-label="`Slide ${idx + 1}`"
        ></button>
      </div>
    </div>

    <!-- 2. แถบจุดเด่นร้านค้า -->
    <div v-if="!isBrowsing" class="max-w-7xl mx-auto px-3 sm:px-6 -mt-4 sm:-mt-6 relative z-20">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-4 bg-base-100 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl shadow-lg border border-base-300">
        <div class="px-2 sm:px-3 py-0.5 sm:py-1">
          <h3 class="font-bold text-xs sm:text-sm">รับประกันสินค้าแท้ 100%</h3>
          <p class="text-[11px] sm:text-xs text-gray-900">คัดสภาพสินค้าคุณภาพทุกชิ้นก่อนจัดส่ง</p>
        </div>
        <div class="px-2 sm:px-3 py-0.5 sm:py-1 border-t md:border-t-0 md:border-l border-base-200 pt-2 md:pt-1">
          <h3 class="font-bold text-xs sm:text-sm">เทียบราคาตลาดญี่ปุ่น (Yuyu-tei)</h3>
          <p class="text-[11px] sm:text-xs text-gray-900">แสดงเรทราคาการ์ดญี่ปุ่นโปร่งใส ตรวจสอบได้จริง</p>
        </div>
        <div class="px-2 sm:px-3 py-0.5 sm:py-1 border-t md:border-t-0 md:border-l border-base-200 pt-2 md:pt-1">
          <h3 class="font-bold text-xs sm:text-sm">จัดส่งไว เช็คเลขพัสดุได้</h3>
          <p class="text-[11px] sm:text-xs text-gray-900">แจ้งเตือนเลขพัสดุทางอีเมลอัตโนมัติ</p>
        </div>
      </div>
    </div>

    <!-- 3. ส่วนแสดงรายการสินค้าล่าสุด + ตัวค้นหา -->
  <div id="latest-products" class="p-3 sm:p-6 max-w-7xl mx-auto" :class="isBrowsing ? 'pt-4 sm:pt-6' : 'mt-4 sm:mt-6'">
      <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 sm:mb-6 border-b border-base-300 pb-3 sm:pb-4">
        <div>
          <h2 class="text-xl sm:text-2xl md:text-3xl font-bold flex flex-wrap items-center gap-2">
            <span>{{ selectedFormat ? `หมวดหมู่: ${selectedFormat}` : 'รายการสินค้าล่าสุด' }}</span>
            <span class="badge badge-neutral text-xs">{{ filteredProducts.length }} รายการ</span>
          </h2>
          <p class="text-xs sm:text-sm text-gray-400 mt-1">คลิกที่รูปสินค้าเพื่อดูภาพขนาดใหญ่ รายละเอียด และเทียบราคาตลาดญี่ปุ่น</p>
        </div>

        <button 
          v-if="authStore.isAdmin" 
          @click="goToAddProduct" 
          class="btn-ctx-success text-xs sm:text-sm rounded-full px-4 py-2 shadow-sm w-full sm:w-auto"
        >
          + เพิ่มสินค้าใหม่
        </button>
      </div>

      <!-- แถบค้นหาชื่อสินค้า / รหัสการ์ด + ตัวกรอง -->
      <div class="flex flex-col lg:flex-row gap-2.5 sm:gap-3 mb-6 sm:mb-8">
        <input 
          type="text" 
          v-model="searchQuery" 
          @input="isBrowsing = true"
          placeholder="ค้นหาชื่อสินค้า หรือรหัสการ์ด (เช่น DZ-BT16)..." 
          class="input input-bordered input-sm sm:input-md w-full lg:flex-1"
        />

        <div class="grid grid-cols-2 sm:grid-cols-3 lg:flex gap-2 sm:gap-3">
          <!-- เลือก Format -->
          <select 
            v-model="selectedFormat" 
            @change="handleFormatChange"
            class="select select-bordered select-sm sm:select-md w-full lg:w-48 text-xs sm:text-sm"
          >
            <option value="">ทุกหมวดหมู่ Format</option>
            <optgroup v-for="game in cardGamesStore.games" :key="game.id" :label="game.name">
              <option :value="game.name">ทุก Format ใน {{ game.name }}</option>
              <option v-for="fmt in game.formats" :key="fmt" :value="fmt">{{ fmt }}</option>
            </optgroup>
            <optgroup label="สินค้าทั่วไป">
              <option value="อุปกรณ์เสริมการ์ด">อุปกรณ์เสริม / ทั่วไป</option>
            </optgroup>
          </select>

          <!-- เลือกประเภทสินค้า -->
          <select 
            v-model="selectedProductType" 
            @change="isBrowsing = true"
            class="select select-bordered select-sm sm:select-md w-full lg:w-48 text-xs sm:text-sm"
          >
            <option value="">ทุกประเภทสินค้า</option>
            <option value="การ์ดแยกใบ">การ์ดแยกใบ</option>
            <option value="บ็อกซ์ / ซองเสริม">บ็อกซ์ / ซองเสริม</option>
            <option value="เซ็ท / เด็คพร้อมเล่น">เซ็ท / เด็คพร้อมเล่น</option>
            <option value="อุปกรณ์เสริม">อุปกรณ์เสริม</option>
          </select>

          <!-- เลือกระดับความแรร์ -->
          <select 
            v-if="!selectedProductType || selectedProductType === 'การ์ดแยกใบ'"
            v-model="selectedRarity" 
            @change="isBrowsing = true"
            class="select select-bordered select-sm sm:select-md w-full lg:w-44 text-xs sm:text-sm col-span-2 sm:col-span-1"
          >
            <option value="">ความแรร์ทั้งหมด</option>
            <option v-for="r in currentRarityOptions" :key="r" :value="r">{{ r }}</option>
          </select>
        </div>

        <button 
          v-if="selectedFormat || selectedProductType || searchQuery || selectedRarity" 
          @click="clearFilters" 
          class="btn btn-ghost btn-sm sm:btn-md"
        >
          ล้างตัวกรอง
        </button>
      </div>

      <div v-if="loading" class="text-center py-10">
        <span class="loading loading-spinner loading-lg text-primary"></span>
        <p class="mt-2 text-base sm:text-lg">กำลังโหลดข้อมูลสินค้า...</p>
      </div>
      <div v-else-if="error" class="text-center text-error text-sm sm:text-base">{{ error }}</div>

      <div v-else-if="filteredProducts.length === 0" class="text-center py-12 sm:py-16 bg-base-100 rounded-2xl border border-base-300 px-4">
        <p class="text-gray-400 text-sm sm:text-lg mb-3">ยังไม่มีสินค้าในหมวดหมู่นี้ หรือไม่พบสินค้าที่ค้นหา</p>
        <button @click="clearFilters" class="btn btn-outline btn-sm">
          ดูสินค้าทั้งหมด
        </button>
      </div>

      <!-- ตารางแสดงสินค้า -->
      <div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-6">
        <div 
          v-for="product in filteredProducts" 
          :key="product.id" 
          class="card bg-base-100 shadow-md sm:shadow-xl border border-base-300 hover:border-primary transition-all duration-200"
        >
          <figure 
            class="px-2.5 pt-2.5 sm:px-4 sm:pt-4 cursor-pointer relative group" 
            @click="selectedProduct = product"
          >
            <img 
              v-if="product.image_url" 
              :src="getImageUrl(product.image_url)" 
              :alt="product.name" 
              class="rounded-lg sm:rounded-xl h-36 sm:h-56 object-contain w-full group-hover:scale-105 transition-transform duration-200"
            />
            <div v-else class="rounded-lg sm:rounded-xl h-36 sm:h-56 w-full bg-base-200 flex items-center justify-center text-gray-400 text-xs sm:text-sm">
              ไม่มีรูปภาพ
            </div>
            <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all hidden sm:flex items-center justify-center rounded-xl m-4">
              <span class="badge badge-neutral opacity-0 group-hover:opacity-100 transition-opacity">คลิกดูรายละเอียด</span>
            </div>
          </figure>

          <div class="card-body p-2.5 sm:p-4">
            <div v-if="product.card_code" class="text-[10px] sm:text-xs font-mono text-info truncate">
              {{ product.card_code }}
            </div>

            <h2 
              class="font-bold text-xs sm:text-lg leading-snug h-9 sm:h-14 line-clamp-2 overflow-hidden cursor-pointer hover:text-primary transition-colors"
              @click="selectedProduct = product"
            >
              {{ product.name }}
            </h2>
            
            <div class="flex flex-wrap justify-between items-center gap-1 text-[10px] sm:text-xs text-gray-700 my-1">
              <span class="truncate max-w-[85px] sm:max-w-[140px]">{{ product.category_name || product.category || 'ไม่ระบุ' }}</span>
              <span v-if="getProductRarity(product)" class="badge badge-outline badge-xs sm:badge-sm">
                {{ getProductRarity(product) }}
              </span>
              <span v-else class="badge badge-ghost badge-xs sm:badge-sm truncate max-w-[90px] sm:max-w-none">
                {{ getProductType(product) }}
              </span>
            </div>

            <div 
              v-if="product.yuyutei_price" 
              class="bg-base-200/90 border border-base-300 rounded-lg px-2 py-1.5 my-1 text-[10px] sm:text-xs"
            >
              <div class="flex justify-between items-center">
                <span class="text-gray-400">Yuyu-tei (JP):</span>
                <span class="font-bold text-warning">
                  {{ Number(product.yuyutei_price).toLocaleString() }} 円 (~฿{{ convertYenToThb(product.yuyutei_price).toLocaleString() }})
                </span>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row justify-between sm:items-end gap-2 mt-auto pt-2 border-t border-base-200">
              <div>
                <p class="text-sm sm:text-xl font-bold text-primary">฿{{ Number(product.price).toLocaleString() }}</p>
                <p class="text-[10px] sm:text-xs" :class="product.stock > 0 ? 'text-success' : 'text-error'">
                  คลัง: {{ product.stock }} ชิ้น
                </p>
              </div>
              
              <div v-if="authStore.isAdmin" class="flex gap-1 w-full sm:w-auto">
                <button 
                  class="btn-ctx-info text-[11px] rounded-lg px-2.5 py-1 flex-1 sm:flex-initial" 
                  @click="goToEditProduct(product.id)"
                >
                  แก้ไข
                </button>
                <button 
                  class="btn-ctx-danger text-[11px] rounded-lg px-2.5 py-1 flex-1 sm:flex-initial" 
                  @click="deleteProductFromHome(product.id, product.name)"
                >
                  ลบ
                </button>
              </div>

              <button 
                v-else
                class="btn-ctx-primary text-xs sm:text-sm rounded-lg px-3 py-1.5 w-full sm:w-auto disabled:opacity-40 disabled:cursor-not-allowed transition-all" 
                :disabled="product.stock === 0"
                @click="handleAddToCart(product)"
              >
                {{ product.stock === 0 ? 'สินค้าหมด' : (addedProductId === product.id ? 'เพิ่มแล้ว!' : 'ใส่ตะกร้า') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal แสดงรายละเอียดสินค้าและตารางเปรียบเทียบราคา Yuyu-tei -->
    <div 
      v-if="selectedProduct" 
      class="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-3 sm:p-4"
      @click="selectedProduct = null"
    >
      <div 
        class="bg-base-100 rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl border border-base-300 relative max-h-[90vh] overflow-y-auto"
        @click.stop
      >
        <button 
          @click="selectedProduct = null" 
          class="btn btn-sm btn-circle btn-ghost absolute right-3 top-3 z-10 bg-base-200/80"
        >
          ✕
        </button>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-center">
          <div class="flex justify-center bg-base-200 p-3 sm:p-4 rounded-xl">
            <img 
              v-if="selectedProduct.image_url" 
              :src="getImageUrl(selectedProduct.image_url)" 
              :alt="selectedProduct.name" 
              class="max-h-[240px] sm:max-h-[420px] w-auto object-contain rounded-lg shadow-md"
            />
            <div v-else class="h-52 sm:h-80 w-full flex items-center justify-center text-gray-400">
              ไม่มีรูปภาพ
            </div>
          </div>

          <div class="flex flex-col h-full justify-between space-y-3 sm:space-y-4">
            <div>
              <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2">
                <span class="badge badge-neutral badge-sm sm:badge-md">{{ getProductType(selectedProduct) }}</span>
                <span v-if="getProductRarity(selectedProduct)" class="badge badge-primary badge-sm sm:badge-md text-white">
                  ความแรร์: {{ getProductRarity(selectedProduct) }}
                </span>
                <span v-if="selectedProduct.card_code" class="badge badge-info badge-outline badge-sm sm:badge-md font-mono">
                  {{ selectedProduct.card_code }}
                </span>
                <span class="text-xs sm:text-sm text-gray-400">
                  {{ selectedProduct.category_name || selectedProduct.category || 'Cardfight!! Vanguard' }}
                </span>
              </div>

              <h2 class="text-lg sm:text-2xl font-bold mb-2 sm:mb-3">{{ selectedProduct.name }}</h2>

              <div class="flex items-baseline gap-3 mb-3">
                <p class="text-2xl sm:text-3xl font-bold text-primary">
                  ฿{{ Number(selectedProduct.price).toLocaleString() }}
                </p>
                <span class="text-xs text-gray-400">ราคาจำหน่ายหน้าร้าน</span>
              </div>

              <div 
                v-if="selectedProduct.yuyutei_price || selectedProduct.card_code || selectedProduct.yuyutei_url" 
                class="bg-amber-50/70 p-3.5 rounded-xl border border-amber-300 mb-3 sm:mb-4 space-y-2"
              >
                <div class="flex items-center justify-between border-b border-amber-200 pb-2">
                  <span class="text-xs sm:text-sm font-bold text-amber-900">เปรียบเทียบราคาตลาดญี่ปุ่น (Yuyu-tei)</span>
                  <span v-if="selectedProduct.card_code" class="text-xs font-mono font-semibold text-slate-600">
                    รหัส: {{ selectedProduct.card_code }}
                  </span>
                </div>

                <div v-if="selectedProduct.yuyutei_price" class="grid grid-cols-2 gap-2 text-xs sm:text-sm py-1">
                  <div>
                    <p class="text-slate-600 text-xs font-medium">ราคาบนเว็บ Yuyu-tei:</p>
                    <p class="font-extrabold text-base sm:text-lg text-slate-900">
                      {{ Number(selectedProduct.yuyutei_price).toLocaleString() }} 円
                    </p>
                  </div>
                  <div>
                    <p class="text-slate-600 text-xs font-medium">คิดเป็นเงินไทย (เรท {{ jpyToThbRate.toFixed(3) }}):</p>
                    <p class="font-extrabold text-base sm:text-lg text-amber-700">
                      ~฿{{ convertYenToThb(selectedProduct.yuyutei_price).toLocaleString() }}
                    </p>
                  </div>
                </div>

                <div v-if="selectedProduct.yuyutei_price" class="text-xs pt-1">
                  <span 
                    v-if="Number(selectedProduct.price) < convertYenToThb(selectedProduct.yuyutei_price)" 
                    class="badge badge-success badge-sm text-white font-semibold"
                  >
                    ราคาหน้าร้านถูกกว่าญี่ปุ่นประมาณ ฿{{ (convertYenToThb(selectedProduct.yuyutei_price) - Number(selectedProduct.price)).toLocaleString() }}
                  </span>
                  <span 
                    v-else-if="Number(selectedProduct.price) === convertYenToThb(selectedProduct.yuyutei_price)" 
                    class="badge badge-info badge-sm text-slate-900 font-semibold"
                  >
                    ราคาเท่ากับเรทตลาดญี่ปุ่น
                  </span>
                  <span v-else class="text-slate-500 font-medium">
                    * ราคาหน้าร้านรวมค่าขนส่งและภาษีนำเข้าจากญี่ปุ่นแล้ว
                  </span>
                </div>

                <div class="pt-1">
                  <a 
                    :href="getYuyuteiLink(selectedProduct)" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    class="btn btn-outline border-amber-500 text-amber-900 hover:bg-amber-500 hover:text-white btn-xs sm:btn-sm w-full font-semibold"
                  >
                    เปิดดูราคาการ์ดใบนี้บนเว็บ Yuyu-tei.jp
                  </a>
                </div>
              </div>

              <div class="bg-slate-100 p-3 sm:p-4 rounded-xl mb-3 sm:mb-4 border border-slate-200">
                <h3 class="text-xs sm:text-sm font-bold text-slate-700 mb-1">รายละเอียดสินค้า:</h3>
                <p class="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                  {{ selectedProduct.description || 'ไม่มีรายละเอียดเพิ่มเติมสำหรับสินค้านี้' }}
                </p>
              </div>

              <p class="text-xs sm:text-sm text-slate-700 font-medium">
                สถานะคลังสินค้า: 
                <span :class="selectedProduct.stock > 0 ? 'text-emerald-700 font-bold' : 'text-rose-600 font-bold'">
                  {{ selectedProduct.stock > 0 ? `มีสินค้าพร้อมส่ง (${selectedProduct.stock} ชิ้น)` : 'สินค้าหมดชั่วคราว' }}
                </span>
              </p>
            </div>

            <div class="pt-3 sm:pt-4 border-t border-base-200 flex flex-wrap justify-end gap-2">
              <button @click="selectedProduct = null" class="btn btn-ghost btn-sm sm:btn-md text-slate-700 font-semibold rounded-xl hover:bg-slate-100">ปิดหน้าต่าง</button>

              <template v-if="authStore.isAdmin">
                <button 
                  class="btn-ctx-info text-xs sm:text-sm rounded-xl px-4 py-2" 
                  @click="goToEditProduct(selectedProduct.id)"
                >
                  แก้ไขสินค้า
                </button>
                <button 
                  class="btn-ctx-danger text-xs sm:text-sm rounded-xl px-4 py-2" 
                  @click="deleteProductFromHome(selectedProduct.id, selectedProduct.name)"
                >
                  ลบสินค้า
                </button>
              </template>

              <button 
                v-else
                class="btn-ctx-primary text-xs sm:text-sm rounded-xl px-5 py-2 shadow-sm flex-1 sm:flex-initial disabled:opacity-40 disabled:cursor-not-allowed transition-all" 
                :disabled="selectedProduct.stock === 0"
                @click="handleAddToCart(selectedProduct); selectedProduct = null;"
              >
                {{ selectedProduct.stock > 0 ? 'หยิบใส่ตะกร้า' : 'สินค้าหมด' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>