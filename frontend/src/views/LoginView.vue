<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../stores/auth';
import { useRouter } from 'vue-router';

const email = ref('');
const password = ref('');
const errorMessage = ref('');
const authStore = useAuthStore();
const router = useRouter();

const handleLogin = async () => {
  errorMessage.value = ''; // เคลียร์ข้อความ error เก่า
  // เรียกฟังก์ชัน login จาก Pinia Store
  const result = await authStore.login(email.value, password.value);
  
  if (result.success) {
    router.push('/'); // ถ้ารหัสถูก ให้เปลี่ยนหน้าไปที่หน้าแรก (Home)
  } else {
    errorMessage.value = result.message; // ถ้ารหัสผิด ให้แสดงข้อความแจ้งเตือน
  }
};
</script>

<template>
  <div class="flex justify-center items-center px-4 py-8 sm:py-12">
    <div class="card w-full max-w-md bg-white shadow-xl border border-slate-200 rounded-2xl">
      <div class="card-body p-5 sm:p-8">
        <h2 class="card-title justify-center text-2xl font-extrabold text-slate-900 mb-4">เข้าสู่ระบบ</h2>

        <form @submit.prevent="handleLogin">
          <!-- ช่องกรอกอีเมล -->
          <div class="form-control w-full">
            <label class="label py-1"><span class="label-text font-semibold text-slate-700">อีเมล</span></label>
            <input type="email" v-model="email" placeholder="example@email.com" class="input input-bordered w-full bg-white" required />
          </div>

          <!-- ช่องกรอกรหัสผ่าน -->
          <div class="form-control w-full mt-3">
            <label class="label py-1"><span class="label-text font-semibold text-slate-700">รหัสผ่าน</span></label>
            <input type="password" v-model="password" placeholder="••••••••" class="input input-bordered w-full bg-white" required />
          </div>

          <!-- แสดงข้อความ Error (ถ้ามี) -->
          <div v-if="errorMessage" class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs sm:text-sm mt-3 text-center font-medium">
            {{ errorMessage }}
          </div>

          <!-- ปุ่มกดยืนยัน -->
          <div class="card-actions justify-center mt-6">
            <button type="submit" class="btn-ctx-success w-full py-2.5 rounded-xl text-sm sm:text-base">เข้าสู่ระบบ</button>
          </div>
        </form>

        <div class="text-center mt-4 text-xs sm:text-sm text-slate-500">
          ยังไม่มีบัญชี? <router-link to="/register" class="text-indigo-600 font-semibold hover:underline">สมัครสมาชิกที่นี่</router-link>
        </div>
      </div>
    </div>
  </div>
</template>