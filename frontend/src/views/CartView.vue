<script setup>
import { useCartStore } from '../stores/cart';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const cartStore = useCartStore();
const authStore = useAuthStore();
const router = useRouter();

const proceedToCheckout = () => {
  if (!authStore.isLoggedIn) {
    alert('กรุณาเข้าสู่ระบบก่อนทำการสั่งซื้อ');
    router.push('/login');
  } else {
    router.push('/checkout');
  }
};

const getImageUrl = (img) => {
  if (!img) return '';
  if (img.startsWith('data:image') || img.startsWith('http')) return img;
  return `https://card-shop-project.onrender.com/uploads/${img.replace(/^\/?uploads[\/\\]/, '')}`;
};
</script>

<template>
  <div class="p-4 sm:p-6 max-w-5xl mx-auto">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 sm:mb-8">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">ตะกร้าสินค้าของคุณ</h1>
        <p class="text-xs sm:text-sm text-slate-500 mt-1">ตรวจสอบรายการและจำนวนสินค้าก่อนดำเนินการกรอกข้อมูลจัดส่ง</p>
      </div>
      <router-link to="/" class="btn-ctx-neutral text-xs sm:text-sm px-4 py-2 rounded-xl self-start sm:self-auto">
        + เลือกซื้อสินค้าเพิ่ม
      </router-link>
    </div>

    <!-- ถ้าไม่มีสินค้าในตะกร้า -->
    <div v-if="cartStore.items.length === 0" class="text-center py-14 bg-white rounded-2xl shadow-sm border border-slate-200 px-4">
      <div class="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      </div>
      <h2 class="text-xl sm:text-2xl font-bold text-slate-800 mb-2">ตะกร้าสินค้าว่างเปล่า</h2>
      <p class="text-sm text-slate-500 mb-6">ยังไม่มีการ์ดหรือสินค้าในตะกร้าของคุณ</p>
      <router-link to="/" class="btn-ctx-primary inline-block px-6 py-2.5 rounded-xl text-sm">
        กลับไปเลือกซื้อการ์ด
      </router-link>
    </div>

    <!-- ถ้ามีสินค้า -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- ฝั่งซ้าย: รายการการ์ด -->
      <div class="lg:col-span-2 space-y-3">
        <div 
          v-for="item in cartStore.items" 
          :key="item.id" 
          class="flex flex-col sm:flex-row sm:items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200 hover:border-indigo-200 transition-colors"
        >
          <div class="flex items-center gap-4 flex-1 min-w-0">
            <img 
              v-if="item.image_url" 
              :src="getImageUrl(item.image_url)" 
              class="w-16 h-22 sm:w-20 sm:h-24 object-contain rounded-xl border border-slate-200 bg-slate-50 shrink-0"
            />
            <div v-else class="w-16 h-22 sm:w-20 sm:h-24 bg-slate-100 rounded-xl flex items-center justify-center text-xs text-slate-400 shrink-0">
              ไม่มีรูป
            </div>

            <div class="flex-1 min-w-0">
              <h3 class="font-bold text-sm sm:text-base text-slate-900 line-clamp-2">{{ item.name }}</h3>
              <p class="text-indigo-600 font-bold text-sm mt-1">฿{{ Number(item.price).toLocaleString() }} / ใบ</p>
              <p class="text-xs text-slate-400 mt-0.5">คลังคงเหลือ: {{ item.stock }} ชิ้น</p>
            </div>
          </div>

          <div class="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
            <!-- ตัวปรับจำนวน -->
            <div class="flex items-center gap-2">
              <button 
                @click="cartStore.decreaseQuantity(item.id)" 
                class="btn-ctx-neutral w-8 h-8 rounded-lg flex items-center justify-center text-sm"
                title="ลดจำนวน"
              >
                -
              </button>
              <span class="w-8 text-center font-bold text-slate-800">{{ item.quantity }}</span>
              <button 
                @click="cartStore.increaseQuantity(item.id)" 
                class="btn-ctx-neutral w-8 h-8 rounded-lg flex items-center justify-center text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                :disabled="item.quantity >= item.stock"
                title="เพิ่มจำนวน"
              >
                +
              </button>
            </div>

            <!-- ราคารวมต่อรายการ -->
            <div class="text-right min-w-[75px]">
              <p class="text-sm sm:text-base font-extrabold text-slate-900">
                ฿{{ (item.price * item.quantity).toLocaleString() }}
              </p>
            </div>

            <!-- ปุ่มลบ -->
            <button @click="cartStore.removeFromCart(item.id)" class="btn-ctx-danger p-2 rounded-xl" title="ลบรายการนี้">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </button>
          </div>
        </div>
      </div>

      <!-- ฝั่งขวา: สรุปยอดเงิน -->
      <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-fit sticky top-24">
        <h2 class="text-lg font-extrabold text-slate-900 mb-4 border-b border-slate-100 pb-3">สรุปคำสั่งซื้อ</h2>
        
        <div class="flex justify-between text-sm text-slate-600 mb-2">
          <span>จำนวนการ์ดรวม:</span>
          <span class="font-bold text-slate-900">{{ cartStore.totalItems }} ใบ</span>
        </div>
        
        <div class="flex justify-between mb-6 pt-3 border-t border-slate-100 text-lg sm:text-xl font-extrabold text-indigo-700">
          <span>ยอดรวมสินค้า:</span>
          <span>฿{{ cartStore.totalPrice.toLocaleString() }}</span>
        </div>

        <button 
          @click="proceedToCheckout" 
          class="btn-ctx-primary w-full py-3 rounded-xl text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm"
        >
          <span>กรอกที่อยู่และชำระเงิน</span>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>

        <p class="text-[11px] text-slate-400 text-center mt-3">
          * ค่าจัดส่งและโค้ดส่วนลดจะคำนวณในขั้นตอนถัดไป
        </p>
      </div>

    </div>
  </div>
</template>
