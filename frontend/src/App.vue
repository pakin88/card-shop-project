<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useAuthStore } from './stores/auth';
import { useCartStore } from './stores/cart';
import { useCardGamesStore } from './stores/cardGames';
import { useRouter, useRoute } from 'vue-router';
import shopLogo from './assets/fbtoy-logo.jpg';

const authStore = useAuthStore();
const cartStore = useCartStore();
const cardGamesStore = useCardGamesStore();
const router = useRouter();
const route = useRoute();

const isMobileMenuOpen = ref(false);

const isVanguardActive = computed(() => {
  const cat = route.query.category;
  if (!cat) return false;
  if (cat === 'แวนการ์ด' || cat === 'แวนการ์ดทั้งหมด') return true;
  return cardGamesStore.vanguardGame?.formats?.includes(cat);
});

const isGameActive = (game) => {
  const cat = route.query.category;
  if (!cat) return false;
  if (cat === game.name) return true;
  return game.formats && game.formats.includes(cat);
};

const goHome = () => {
  isMobileMenuOpen.value = false;
  window.location.href = '/'; 
};

const selectFormat = (format) => {
  isMobileMenuOpen.value = false;
  openDropdown.value = null;
  if (format) {
    router.push({ path: '/', query: { category: format } });
  } else {
    router.push({ path: '/' });
  }
};

// ==========================================
// ควบคุม Dropdown ให้เสถียร ไม่หายเมื่อเลื่อนเมาส์ลงมาคลิก
// ==========================================
const openDropdown = ref(null);
let dropdownCloseTimer = null;

const openDropdownMenu = (key) => {
  if (dropdownCloseTimer) {
    clearTimeout(dropdownCloseTimer);
    dropdownCloseTimer = null;
  }
  openDropdown.value = key;
};

const scheduleCloseDropdown = () => {
  if (dropdownCloseTimer) clearTimeout(dropdownCloseTimer);
  dropdownCloseTimer = setTimeout(() => {
    openDropdown.value = null;
  }, 150);
};

const handleLogout = () => {
  isMobileMenuOpen.value = false;
  authStore.logout();
  router.push('/login');
};

// ==========================================
// ลูกเล่น Sliding Pill / Floating Background
// ==========================================
const navGroupRef = ref(null);
const hoveredNavKey = ref(null);
const pillStyle = ref({
  opacity: 0,
  left: '0px',
  width: '0px',
  height: '0px',
});

const isPillActive = (key) => {
  if (hoveredNavKey.value !== null) {
    return hoveredNavKey.value === key;
  }
  if (key === 'all') {
    return !route.query.category && route.path === '/';
  }
  if (key === 'vanguard') {
    return isVanguardActive.value;
  }
  const found = cardGamesStore.otherGames?.find(g => g.name === key);
  return found ? isGameActive(found) : false;
};

const positionPillOnElement = (el) => {
  if (!el || !navGroupRef.value) return;
  const containerRect = navGroupRef.value.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();
  pillStyle.value = {
    opacity: 1,
    left: `${elRect.left - containerRect.left}px`,
    top: `${elRect.top - containerRect.top}px`,
    width: `${elRect.width}px`,
    height: `${elRect.height}px`,
  };
};

const onNavHover = (key, e) => {
  hoveredNavKey.value = key;
  positionPillOnElement(e.currentTarget);
};

const onNavLeave = () => {
  hoveredNavKey.value = null;
  updateActivePill();
};

const updateActivePill = () => {
  nextTick(() => {
    if (!navGroupRef.value) return;
    const activeEl = navGroupRef.value.querySelector('[data-pill-active="true"]');
    if (activeEl) {
      positionPillOnElement(activeEl);
    } else {
      pillStyle.value = {
        ...pillStyle.value,
        opacity: 0,
      };
    }
  });
};

onMounted(() => {
  setTimeout(() => {
    updateActivePill();
  }, 100);
  window.addEventListener('resize', updateActivePill);
});

onUnmounted(() => {
  window.removeEventListener('resize', updateActivePill);
});

watch(() => route.query.category, () => {
  updateActivePill();
});

watch(() => route.path, () => {
  updateActivePill();
});

// ==========================================
// อนิเมชั่นตะกร้าสินค้าลอยมุมซ้ายล่าง
// ==========================================
const isCartBouncing = ref(false);
const showCartToast = ref(false);
let cartBounceTimer = null;
let cartToastTimer = null;

const showFloatingCart = computed(() => {
  if (authStore.isAdmin) return false;
  if (route.path === '/cart' || route.path === '/checkout') return false;
  return true;
});

watch(() => cartStore.totalItems, (newVal, oldVal) => {
  if (newVal > (oldVal || 0)) {
    isCartBouncing.value = false;
    nextTick(() => {
      isCartBouncing.value = true;
    });
    if (cartBounceTimer) clearTimeout(cartBounceTimer);
    cartBounceTimer = setTimeout(() => {
      isCartBouncing.value = false;
    }, 700);

    showCartToast.value = true;
    if (cartToastTimer) clearTimeout(cartToastTimer);
    cartToastTimer = setTimeout(() => {
      showCartToast.value = false;
    }, 2400);
  }
});
</script>

<template>
  <div data-theme="light" class="min-h-screen flex flex-col bg-base-200 text-base-content relative overflow-x-hidden">
    
    <!-- แถบเมนูด้านข้าง (Sidebar Drawer) สำหรับมือถือ สไตล์ ToDesktop Clean Drawer -->
    <!-- 1. Overlay สีดำโปร่งแสงพร้อม Backdrop blur -->
    <div 
      v-if="isMobileMenuOpen" 
      class="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-50 lg:hidden transition-opacity"
      @click="isMobileMenuOpen = false"
    ></div>

    <!-- 2. ตัว Sidebar เลื่อนจากขวาแบบ Clean Sheet -->
    <div 
      class="fixed top-0 right-0 h-full w-4/5 max-w-[320px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-out lg:hidden flex flex-col border-l border-slate-200"
      :class="isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'"
    >
      <!-- หัวเมนู -->
      <div class="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
        <div class="flex items-center gap-2.5">
          <img :src="shopLogo" alt="FB&Toy Logo" class="w-9 h-9 rounded-xl object-cover border border-slate-200 shadow-sm bg-white" />
          <div class="flex flex-col">
            <span class="font-extrabold text-base tracking-tight text-slate-900 leading-tight">FB&Toy</span>
            <span class="text-[10px] text-slate-400 font-medium">Trading Card Game</span>
          </div>
        </div>
        <button @click="isMobileMenuOpen = false" class="btn btn-ghost btn-xs btn-circle text-slate-400 hover:text-slate-800">
          ✕
        </button>
      </div>

      <!-- เนื้อหาในเมนู -->
      <div class="p-4 flex-1 overflow-y-auto flex flex-col gap-4">
        
        <!-- ข้อมูลบัญชีผู้ใช้ หรือ ปุ่มเข้าสู่ระบบ/สมัครสมาชิก -->
        <router-link 
          v-if="authStore.isLoggedIn" 
          to="/profile" 
          @click="isMobileMenuOpen = false"
          class="bg-slate-50 hover:bg-indigo-50 p-3 rounded-2xl border border-slate-200 hover:border-indigo-300 transition-all block"
        >
          <div class="flex items-center justify-between gap-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-full overflow-hidden bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0 border border-slate-200">
                <img v-if="authStore.user?.profile_image || authStore.user?.avatar_url" :src="authStore.user.profile_image || authStore.user.avatar_url" alt="Avatar" class="w-full h-full object-cover" />
                <span v-else>{{ (authStore.user?.username || 'U').charAt(0).toUpperCase() }}</span>
              </div>
              <div class="min-w-0">
                <p class="text-[11px] text-slate-400 mb-0.5">คลิกเพื่อแก้ไขโปรไฟล์</p>
                <p class="font-bold text-sm text-slate-800 truncate">{{ authStore.user?.username }}</p>
              </div>
            </div>
            <span class="text-xs font-semibold text-indigo-600 shrink-0">โปรไฟล์</span>
          </div>
        </router-link>
        <div v-else class="flex flex-col gap-2">
          <router-link 
            to="/register" 
            @click="isMobileMenuOpen = false" 
            class="btn btn-sm bg-slate-900 hover:bg-primary text-white rounded-full font-medium w-full shadow-sm border-none flex items-center justify-center gap-1.5 transition-all"
          >
            <span>สมัครสมาชิก</span>
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </router-link>
          <router-link 
            to="/login" 
            @click="isMobileMenuOpen = false" 
            class="btn btn-sm btn-ghost text-slate-700 hover:bg-slate-900 hover:text-white rounded-full font-medium w-full border border-slate-200 transition-all"
          >
            เข้าสู่ระบบ
          </router-link>
        </div>

        <div class="border-t border-slate-100 pt-3">
          <p class="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2">หมวดหมู่สินค้า</p>

          <!-- รายการหมวดหมู่การ์ดเกม (ใช้ Flex Layout ชัดเจน ไม่ซ้อนทับกัน) -->
          <div class="flex flex-col gap-1">
            <button 
              @click="selectFormat(null)" 
              class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-left transition-all"
              :class="!route.query.category && route.path === '/' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
              <span class="flex-1 truncate">หน้าแรก / ทั้งหมด</span>
            </button>
            
            <p class="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 pt-3 pb-1">การ์ดแวนการ์ด</p>
            <button 
              @click="selectFormat('แวนการ์ด')" 
              class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-left transition-all"
              :class="route.query.category === 'แวนการ์ด' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'"
            >
              <span class="w-2 h-2 rounded-full shrink-0" :class="route.query.category === 'แวนการ์ด' ? 'bg-indigo-400' : 'bg-slate-300'"></span>
              <span class="flex-1 truncate">แวนการ์ดทั้งหมด</span>
            </button>
            <button 
              v-for="format in cardGamesStore.vanguardGame.formats" 
              :key="format"
              @click="selectFormat(format)" 
              class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-left transition-all"
              :class="route.query.category === format ? 'bg-slate-900 text-white font-semibold shadow-sm' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
              <span class="flex-1 truncate">{{ format }}</span>
            </button>

            <!-- การ์ดเกมอื่นๆ -->
            <template v-if="cardGamesStore.otherGames.length > 0">
              <p class="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 pt-3 pb-1">การ์ดเกมอื่นๆ</p>
              <template v-for="game in cardGamesStore.otherGames" :key="game.id">
                <button 
                  @click="selectFormat(game.name)" 
                  class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-left transition-all"
                  :class="route.query.category === game.name ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'"
                >
                  <span class="w-2 h-2 rounded-full shrink-0" :class="route.query.category === game.name ? 'bg-indigo-400' : 'bg-slate-300'"></span>
                  <span class="flex-1 truncate">{{ game.name }} (ทั้งหมด)</span>
                </button>
                <template v-for="fmt in game.formats" :key="fmt">
                  <button 
                    v-if="fmt !== game.name" 
                    @click="selectFormat(fmt)" 
                    class="w-full flex items-center gap-2.5 pl-8 pr-3.5 py-2 rounded-xl text-xs font-medium text-left transition-all"
                    :class="route.query.category === fmt ? 'bg-slate-900 text-white font-semibold shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0"></span>
                    <span class="flex-1 truncate">{{ fmt }}</span>
                  </button>
                </template>
              </template>
            </template>
          </div>
        </div>

        <div v-if="!authStore.isAdmin || authStore.isLoggedIn" class="border-t border-slate-100 pt-3">
          <p class="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2">เมนูผู้ใช้งาน</p>
          <div class="flex flex-col gap-2">
            <router-link 
              v-if="!authStore.isAdmin" 
              to="/cart" 
              @click="isMobileMenuOpen = false" 
              class="btn-ctx-primary w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm"
            >
              <div class="flex items-center gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                <span>ตะกร้าสินค้า</span>
              </div>
              <span v-if="cartStore.totalItems > 0" class="badge badge-sm bg-rose-500 border-none text-white font-bold">
                {{ cartStore.totalItems }}
              </span>
            </router-link>

            <router-link 
              v-if="authStore.isLoggedIn && !authStore.isAdmin" 
              to="/my-orders" 
              @click="isMobileMenuOpen = false" 
              class="btn-ctx-info w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              <span>ประวัติการสั่งซื้อ</span>
            </router-link>

            <router-link 
              v-if="authStore.isLoggedIn" 
              to="/profile" 
              @click="isMobileMenuOpen = false" 
              class="btn-ctx-neutral w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              <span>โปรไฟล์ของฉัน</span>
            </router-link>
            
            <template v-if="authStore.isLoggedIn && authStore.isAdmin">
              <router-link 
                to="/admin/dashboard" 
                @click="isMobileMenuOpen = false" 
                class="btn-ctx-indigo w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                <span>แดชบอร์ดร้านค้า (Admin)</span>
              </router-link>
              <router-link 
                to="/admin/orders" 
                @click="isMobileMenuOpen = false" 
                class="btn-ctx-warning w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                <span>จัดการออเดอร์ (Admin)</span>
              </router-link>
              <router-link 
                to="/admin/products" 
                @click="isMobileMenuOpen = false" 
                class="btn-ctx-success w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                <span>จัดการสินค้า (Admin)</span>
              </router-link>
            </template>
          </div>
        </div>
      </div>

      <!-- ปุ่มออกจากระบบ (อยู่ล่างสุดของเมนู) -->
      <div v-if="authStore.isLoggedIn" class="p-4 border-t border-slate-200 mt-auto bg-slate-50">
        <button @click="handleLogout" class="btn-ctx-danger text-sm font-semibold p-2.5 w-full rounded-full text-center">
          ออกจากระบบ
        </button>
      </div>
    </div>


    <!-- Navbar หลัก (Solid White + Clean border + Sliding Pill + Context-Aware Buttons) -->
    <header class="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-sm transition-all duration-300">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16">
          
          <!-- ฝั่งซ้าย: โลโก้ร้าน FB&Toy -->
          <div class="flex items-center gap-6">
            <button @click="goHome" class="flex items-center gap-2.5 group text-left focus:outline-none">
              <img 
                :src="shopLogo" 
                alt="FB&Toy Logo" 
                class="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-sm bg-white group-hover:scale-105 transition-transform"
              />
              <div class="flex flex-col">
                <span class="font-extrabold text-base sm:text-lg tracking-tight text-slate-900 group-hover:text-primary transition-colors flex items-center gap-1">
                  FB&Toy
                  <span class="inline-block w-1.5 h-1.5 rounded-full bg-primary"></span>
                </span>
                <span class="text-[10px] text-slate-500 -mt-1 font-medium tracking-wide">Trading Card Game • อุบลราชธานี</span>
              </div>
            </button>

            <div class="h-5 w-px bg-slate-200 hidden lg:block"></div>

            <!-- เมนูกึ่งกลาง / ซ้าย: Navigation Links (Sliding Pill / Floating Background) -->
            <nav 
              ref="navGroupRef"
              @mouseleave="onNavLeave"
              class="hidden lg:flex items-center gap-1 bg-slate-100 p-1.5 rounded-full border border-slate-200/90 relative select-none"
            >
              <!-- แถบ Sliding Pill เลื่อนตามเมาส์อย่างนุ่มนวล -->
              <div 
                class="absolute rounded-full bg-slate-900 pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-sm"
                :style="{
                  left: pillStyle.left,
                  top: pillStyle.top,
                  width: pillStyle.width,
                  height: pillStyle.height,
                  opacity: pillStyle.opacity
                }"
              ></div>

              <!-- 1. ปุ่ม "ทั้งหมด" -->
              <button 
                @mouseenter="onNavHover('all', $event)"
                @click="selectFormat(null)" 
                :data-pill-active="!route.query.category && route.path === '/'"
                class="relative z-10 px-5 py-2 rounded-full text-sm font-semibold transition-colors duration-200 focus:outline-none"
                :class="isPillActive('all') ? 'text-white' : 'text-slate-600 hover:text-slate-900'"
              >
                ทั้งหมด
              </button>

              <!-- 2. เมนู "แวนการ์ด" (ดรอปดาวน์พร้อมสะพานเชื่อม Hover ไม่ให้หลุด) -->
              <div 
                class="dropdown relative"
                :class="{ 'dropdown-open': openDropdown === 'vanguard' }"
                @mouseenter="openDropdownMenu('vanguard')"
                @mouseleave="scheduleCloseDropdown"
              >
                <div 
                  tabindex="0" 
                  role="button" 
                  @mouseenter="onNavHover('vanguard', $event)"
                  :data-pill-active="isVanguardActive"
                  class="relative z-10 px-5 py-2 rounded-full text-sm font-semibold transition-colors duration-200 flex items-center gap-1.5 cursor-pointer focus:outline-none"
                  :class="isPillActive('vanguard') ? 'text-white' : 'text-slate-600 hover:text-slate-900'"
                >
                  <span>แวนการ์ด</span>
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>

                <!-- Dropdown Content: ใช้ pt-2 เป็นสะพานเชื่อมเมาส์แทน mt-2 เพื่อไม่ให้หลุด hover -->
                <div 
                  tabindex="0" 
                  class="dropdown-content z-50 pt-2 left-0 top-full"
                >
                  <div class="bg-white shadow-2xl rounded-2xl w-56 border border-slate-200 text-slate-800 p-1.5 overflow-hidden">
                    <div class="px-3.5 py-2 bg-slate-50 border-b border-slate-100 rounded-xl mb-1 flex justify-between items-center">
                      <span class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">เลือก Format แวนการ์ด</span>
                      <span class="badge badge-xs badge-neutral">Vanguard</span>
                    </div>
                    <button 
                      @click="selectFormat('แวนการ์ด')" 
                      class="w-full text-left rounded-xl py-2 px-3 text-xs sm:text-sm font-medium transition-all flex items-center justify-between"
                      :class="route.query.category === 'แวนการ์ด' ? 'bg-primary text-white font-bold shadow-sm' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'"
                    >
                      <span>แวนการ์ดทั้งหมด</span>
                      <span v-if="route.query.category === 'แวนการ์ด'">✓</span>
                    </button>
                    <button 
                      v-for="format in cardGamesStore.vanguardGame.formats" 
                      :key="format"
                      @click="selectFormat(format)" 
                      class="w-full text-left rounded-xl py-2 px-3 text-xs sm:text-sm font-medium transition-all flex items-center justify-between"
                      :class="route.query.category === format ? 'bg-primary text-white font-bold shadow-sm' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'"
                    >
                      <span>{{ format }}</span>
                      <span v-if="route.query.category === format">✓</span>
                    </button>
                  </div>
                </div>
              </div>

              <!-- 3. การ์ดเกมอื่นๆ -->
              <template v-for="game in cardGamesStore.otherGames" :key="game.id">
                <div 
                  v-if="game.formats && game.formats.length > 1" 
                  class="dropdown relative"
                  :class="{ 'dropdown-open': openDropdown === game.name }"
                  @mouseenter="openDropdownMenu(game.name)"
                  @mouseleave="scheduleCloseDropdown"
                >
                  <div 
                    tabindex="0" 
                    role="button" 
                    @mouseenter="onNavHover(game.name, $event)"
                    :data-pill-active="isGameActive(game)"
                    class="relative z-10 px-5 py-2 rounded-full text-sm font-semibold transition-colors duration-200 flex items-center gap-1.5 cursor-pointer focus:outline-none"
                    :class="isPillActive(game.name) ? 'text-white' : 'text-slate-600 hover:text-slate-900'"
                  >
                    <span>{{ game.name }}</span>
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                  <div 
                    tabindex="0" 
                    class="dropdown-content z-50 pt-2 left-0 top-full"
                  >
                    <div class="bg-white shadow-2xl rounded-2xl w-56 border border-slate-200 text-slate-800 p-1.5 overflow-hidden">
                      <div class="px-3.5 py-2 bg-slate-50 border-b border-slate-100 rounded-xl mb-1">
                        <span class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">{{ game.name }}</span>
                      </div>
                      <button 
                        @click="selectFormat(game.name)" 
                        class="w-full text-left rounded-xl py-2 px-3 text-xs sm:text-sm font-medium transition-all flex items-center justify-between"
                        :class="route.query.category === game.name ? 'bg-primary text-white font-bold shadow-sm' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'"
                      >
                        <span>ทั้งหมด ({{ game.name }})</span>
                        <span v-if="route.query.category === game.name">✓</span>
                      </button>
                      <button 
                        v-for="fmt in game.formats" 
                        :key="fmt"
                        @click="selectFormat(fmt)" 
                        class="w-full text-left rounded-xl py-2 px-3 text-xs sm:text-sm font-medium transition-all flex items-center justify-between"
                        :class="route.query.category === fmt ? 'bg-primary text-white font-bold shadow-sm' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'"
                      >
                        <span>{{ fmt }}</span>
                        <span v-if="route.query.category === fmt">✓</span>
                      </button>
                    </div>
                  </div>
                </div>

                <button 
                  v-else 
                  @mouseenter="onNavHover(game.name, $event)"
                  @click="selectFormat(game.formats[0] || game.name)" 
                  :data-pill-active="route.query.category === (game.formats[0] || game.name)"
                  class="relative z-10 px-5 py-2 rounded-full text-sm font-semibold transition-colors duration-200 focus:outline-none"
                  :class="isPillActive(game.name) ? 'text-white' : 'text-slate-600 hover:text-slate-900'"
                >
                  {{ game.name }}
                </button>
              </template>
            </nav>
          </div>

          <!-- ฝั่งขวา: ปุ่ม Action ที่เปลี่ยนสีตามบริบท -->
          <div class="flex items-center gap-2 sm:gap-3">
            <!-- เมนูผู้ใช้สำหรับจอคอมพิวเตอร์ (Context-Aware Hover) -->
            <div class="hidden lg:flex items-center gap-2">
              <template v-if="authStore.isLoggedIn">
                <!-- ประวัติการสั่งซื้อ: ฟ้า Hover กลายเป็นฟ้าตัวหนังสือขาว -->
                <router-link 
                  v-if="!authStore.isAdmin" 
                  to="/my-orders" 
                  class="btn-ctx-info text-xs rounded-full px-3.5 py-1.5"
                >
                  ประวัติการสั่งซื้อ
                </router-link>

                <template v-if="authStore.isAdmin">
                  <!-- แดชบอร์ด: ม่วงคราม Hover กลายเป็นม่วงครามตัวหนังสือขาว -->
                  <router-link 
                    to="/admin/dashboard" 
                    class="btn-ctx-indigo text-xs rounded-full px-3.5 py-1.5"
                  >
                    แดชบอร์ด
                  </router-link>
                  <!-- จัดการออเดอร์: ส้มอำพัน Hover กลายเป็นส้มอำพันตัวหนังสือขาว -->
                  <router-link 
                    to="/admin/orders" 
                    class="btn-ctx-warning text-xs rounded-full px-3.5 py-1.5"
                  >
                    จัดการออเดอร์
                  </router-link>
                  <!-- จัดการสินค้า: เขียวมรกต Hover กลายเป็นเขียวตัวหนังสือขาว -->
                  <router-link 
                    to="/admin/products" 
                    class="btn-ctx-success text-xs rounded-full px-3.5 py-1.5"
                  >
                    จัดการสินค้า
                  </router-link>
                </template>

                <!-- ชื่อผู้ใช้ (คลิกเพื่อเข้าหน้าโปรไฟล์ลูกค้า) -->
                <router-link 
                  to="/profile"
                  title="จัดการโปรไฟล์และที่อยู่จัดส่ง"
                  class="flex items-center gap-2 bg-slate-100 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 pl-1.5 pr-3 py-1 rounded-full transition-all group"
                >
                  <div class="w-6 h-6 rounded-full overflow-hidden bg-indigo-600 text-white flex items-center justify-center text-[11px] font-bold shrink-0 relative">
                    <img v-if="authStore.user?.profile_image || authStore.user?.avatar_url" :src="authStore.user.profile_image || authStore.user.avatar_url" alt="Avatar" class="w-full h-full object-cover" />
                    <span v-else>{{ (authStore.user?.username || 'U').charAt(0).toUpperCase() }}</span>
                  </div>
                  <span class="text-xs font-semibold text-slate-700 group-hover:text-indigo-700">
                    {{ authStore.user?.username }}
                  </span>
                </router-link>

                <!-- ออกจากระบบ: แดง Hover กลายเป็นสีแดงตัวหนังสือขาว -->
                <button 
                  @click="handleLogout" 
                  class="btn-ctx-danger text-xs rounded-full px-3.5 py-1.5"
                >
                  ออกจากระบบ
                </button>
              </template>

              <template v-else>
                <!-- เข้าสู่ระบบ: ปกติขาว Hover เป็นสีดำตัวหนังสือขาว -->
                <router-link 
                  to="/login" 
                  class="text-xs sm:text-sm font-semibold text-slate-700 border border-slate-300 bg-white hover:bg-slate-900 hover:text-white hover:border-slate-900 rounded-full px-4 py-1.5 shadow-sm active:scale-95 transition-all duration-200"
                >
                  เข้าสู่ระบบ
                </router-link>
                <!-- สมัครสมาชิก: ดำ Hover เป็นสี Primary ตัวหนังสือขาว -->
                <router-link 
                  to="/register" 
                  class="text-xs sm:text-sm font-semibold text-white bg-slate-900 border border-slate-900 hover:bg-primary hover:border-primary rounded-full px-4 py-1.5 shadow-sm hover:shadow-md hover:shadow-primary/25 active:scale-95 transition-all duration-200 flex items-center gap-1.5"
                >
                  <span>สมัครสมาชิก</span>
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </router-link>
              </template>
            </div>

            <!-- ปุ่มเปิดเมนู Hamburger สำหรับมือถือ -->
            <button 
              @click="isMobileMenuOpen = true" 
              class="btn btn-ghost btn-sm btn-circle lg:hidden text-slate-700 hover:bg-slate-100 border border-slate-200"
              aria-label="เปิดเมนู"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>

        </div>
      </div>
    </header>

    <!-- เนื้อหาของแต่ละหน้า -->
    <main class="flex-grow pb-20 sm:pb-6">
      <router-view />
    </main>

    <!-- Footer ด้านล่างสำหรับข้อมูลร้าน FB&Toy -->
    <footer class="bg-base-300 text-base-content border-t border-base-100 mt-12 md:mt-16">
      <div class="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
        <div>
          <div class="flex items-center gap-2.5 mb-3">
            <img :src="shopLogo" alt="FB&Toy Logo" class="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-sm bg-white shrink-0" />
            <div>
              <h3 class="text-lg md:text-xl font-extrabold text-primary leading-tight">FB&Toy</h3>
              <p class="text-[11px] font-semibold text-slate-500">Trading Card Game</p>
            </div>
          </div>
          <p class="text-xs md:text-sm text-slate-600 leading-relaxed">
            ร้านการ์ด จ.อุบลราชธานี Official ของทาง Kidz And Kitz ศูนย์รวมการ์ดไฟท์ แวนการ์ด และการ์ดเกมครบวงจร การันตีของแท้ แพ็คกันกระแทกอย่างดีทุกออเดอร์
          </p>
        </div>

        <div>
          <h4 class="font-bold text-sm md:text-base mb-2 md:mb-3 text-slate-800">หมวดหมู่ Format สินค้า</h4>
          <ul class="space-y-1.5 text-xs md:text-sm text-slate-600">
            <li><button @click="selectFormat('แวนการ์ด D ไทย')" class="hover:text-primary transition-colors">- แวนการ์ด D ไทย (Vanguard D TH)</button></li>
            <li><button @click="selectFormat('แวนการ์ด D JP')" class="hover:text-primary transition-colors">- แวนการ์ด D JP (Vanguard D Japan)</button></li>
            <li><button @click="selectFormat('แวนการ์ด Premium')" class="hover:text-primary transition-colors">- แวนการ์ด Premium / V-Series</button></li>
          </ul>
        </div>

        <div>
          <h4 class="font-bold text-sm md:text-base mb-2 md:mb-3 text-slate-800">วันและเวลาเปิดบริการ</h4>
          <ul class="space-y-2 text-xs md:text-sm text-slate-600">
            <li class="bg-white/70 px-3 py-2 rounded-xl border border-slate-200/80">
              <p class="font-semibold text-slate-800">จันทร์ - ศุกร์</p>
              <p class="text-slate-600">13.00 น. - 22.00 น.</p>
            </li>
            <li class="bg-white/70 px-3 py-2 rounded-xl border border-slate-200/80">
              <p class="font-semibold text-slate-800">เสาร์ - อาทิตย์ และวันหยุดพิเศษ</p>
              <p class="text-slate-600">12.00 น. - 22.00 น.</p>
            </li>
          </ul>
        </div>

        <div>
          <h4 class="font-bold text-sm md:text-base mb-2 md:mb-3 text-slate-800">ติดต่อร้าน FB&Toy</h4>
          <ul class="space-y-2.5 text-xs md:text-sm text-slate-700">
            <li class="flex items-center gap-2">
              <span class="badge badge-primary badge-sm text-white shrink-0">FB</span>
              <a href="https://www.facebook.com/FBandToy?locale=th_TH" target="_blank" rel="noopener noreferrer" class="hover:text-primary underline truncate">
                Facebook: FB&Toy
              </a>
            </li>
            <li class="flex items-center gap-2">
              <span class="badge badge-info badge-sm text-slate-900 shrink-0">Email</span>
              <a href="mailto:supaponsawasdipan@gmail.com" class="hover:text-primary underline truncate">
                supaponsawasdipan@gmail.com
              </a>
            </li>
            <li class="flex items-center gap-2">
              <span class="badge badge-neutral badge-sm shrink-0">โทร</span>
              <a href="tel:0804426810" class="hover:text-primary font-semibold">
                080-442-6810
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div class="bg-base-100 py-4 text-center text-xs text-slate-500 border-t border-base-200 px-4">
        © {{ new Date().getFullYear() }} FB&Toy Trading Card Game (Ubon Ratchathani). All rights reserved.
      </div>
    </footer>

    <!-- ปุ่มตะกร้าสินค้าลอยมุมขวาล่างจอ (Floating Action Button + Animation) -->
    <div 
      v-if="showFloatingCart"
      class="fixed bottom-4 right-4 sm:bottom-7 sm:right-7 z-40 flex items-center justify-end gap-3 pointer-events-none"
    >
      <!-- แถบแจ้งเตือนเด้งอัตโนมัติทางซ้ายของปุ่มเมื่อกดเพิ่มสินค้าลงตะกร้า -->
      <transition
        enter-active-class="transition-all duration-300 ease-out"
        enter-from-class="opacity-0 translate-x-3 scale-95"
        enter-to-class="opacity-100 translate-x-0 scale-100"
        leave-active-class="transition-all duration-200 ease-in"
        leave-from-class="opacity-100 translate-x-0 scale-100"
        leave-to-class="opacity-0 translate-x-2 scale-95"
      >
        <router-link
          v-if="showCartToast"
          to="/cart"
          class="pointer-events-auto flex items-center gap-2 bg-white/95 backdrop-blur-md border border-indigo-200 text-slate-800 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-full shadow-xl text-xs sm:text-sm font-semibold hover:border-indigo-400 transition-colors max-w-[calc(100vw-6rem)]"
        >
          <span class="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-500 animate-ping shrink-0"></span>
          <span class="truncate">เพิ่มลงตะกร้าแล้ว</span>
          <span class="text-indigo-700 font-extrabold shrink-0">฿{{ cartStore.totalPrice.toLocaleString() }}</span>
          <span class="text-[11px] text-indigo-600 underline shrink-0">ดูตะกร้า</span>
        </router-link>
      </transition>

      <router-link
        to="/cart"
        aria-label="เปิดตะกร้าสินค้า"
        class="pointer-events-auto relative group flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-tr from-indigo-600 to-primary text-white shadow-xl shadow-indigo-500/30 border-2 border-white/80 hover:scale-110 hover:shadow-2xl hover:shadow-indigo-500/45 active:scale-95 transition-all duration-300 shrink-0"
        :class="{ 'animate-cart-pop': isCartBouncing }"
      >
        <!-- วงคลื่น Ripple เมื่อมีการเพิ่มสินค้า -->
        <span 
          v-if="isCartBouncing" 
          class="absolute inset-0 rounded-full bg-indigo-500 animate-cart-ring pointer-events-none"
        ></span>

        <!-- ไอคอนตะกร้า -->
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 sm:h-7 sm:w-7 relative z-10 transition-transform duration-300 group-hover:-rotate-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>

        <!-- Badge จำนวนสินค้า -->
        <span 
          v-if="cartStore.totalItems > 0"
          class="absolute -top-1 -right-1 min-w-[24px] h-6 px-1.5 rounded-full bg-rose-500 text-white text-xs font-extrabold flex items-center justify-center border-2 border-white shadow-md z-20 transition-transform duration-200 group-hover:scale-110"
        >
          {{ cartStore.totalItems }}
        </span>

        <!-- แถบข้อความลอยเมื่อ Hover (Desktop) แสดงด้านซ้ายของปุ่ม -->
        <div 
          v-if="!showCartToast"
          class="hidden sm:flex items-center gap-2 absolute right-full mr-3 px-3.5 py-2 rounded-full bg-slate-900/95 text-white text-xs font-semibold whitespace-nowrap shadow-lg opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 pointer-events-none"
        >
          <span>ตะกร้าสินค้า</span>
          <span v-if="cartStore.totalItems > 0" class="text-indigo-300 font-bold">
            ({{ cartStore.totalItems }} ชิ้น • ฿{{ cartStore.totalPrice.toLocaleString() }})
          </span>
        </div>
      </router-link>
    </div>
  </div>
</template>
