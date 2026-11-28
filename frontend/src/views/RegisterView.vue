<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../stores/auth';
import { useRouter } from 'vue-router';

const authStore = useAuthStore();
const router = useRouter();

const formData = ref({
  username: '',
  email: '',
  password: '',
  full_name: '',
  phone: ''
});

const errorMessage = ref('');
const isSubmitting = ref(false);

const handleRegister = async () => {
  isSubmitting.value = true;
  errorMessage.value = '';

  const result = await authStore.register(formData.value);
  
  if (result.success) {
    alert('สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ');
    router.push('/login'); // พาไปหน้าล็อกอิน
  } else {
    errorMessage.value = result.message;
  }
  isSubmitting.value = false;
};
</script>

<template>
  <div class="flex justify-center items-center px-4 py-8 sm:py-12">
    <div class="card w-full max-w-md bg-white shadow-xl border border-slate-200 rounded-2xl">
      <div class="card-body p-5 sm:p-8">
        <h2 class="card-title justify-center text-2xl font-extrabold text-slate-900 mb-4">สมัครสมาชิกใหม่</h2>

        <form @submit.prevent="handleRegister">
          <div class="form-control w-full">
            <label class="label py-1"><span class="label-text font-semibold text-slate-700">ชื่อผู้ใช้ (Username) *</span></label>
            <input type="text" v-model="formData.username" class="input input-bordered w-full bg-white" required />
          </div>

          <div class="form-control w-full mt-2">
            <label class="label py-1"><span class="label-text font-semibold text-slate-700">อีเมล *</span></label>
            <input type="email" v-model="formData.email" class="input input-bordered w-full bg-white" required />
          </div>

          <div class="form-control w-full mt-2">
            <label class="label py-1"><span class="label-text font-semibold text-slate-700">รหัสผ่าน *</span></label>
            <input type="password" v-model="formData.password" class="input input-bordered w-full bg-white" required />
          </div>

          <div class="form-control w-full mt-2">
            <label class="label py-1"><span class="label-text font-semibold text-slate-700">ชื่อ-นามสกุล</span></label>
            <input type="text" v-model="formData.full_name" class="input input-bordered w-full bg-white" />
          </div>

          <div class="form-control w-full mt-2">
            <label class="label py-1"><span class="label-text font-semibold text-slate-700">เบอร์โทรศัพท์</span></label>
            <input type="text" v-model="formData.phone" class="input input-bordered w-full bg-white" />
          </div>

          <div v-if="errorMessage" class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs sm:text-sm mt-3 text-center font-medium">
            {{ errorMessage }}
          </div>

          <div class="card-actions justify-center mt-6">
            <button type="submit" class="btn-ctx-primary w-full py-2.5 rounded-xl text-sm sm:text-base flex items-center justify-center gap-2" :disabled="isSubmitting">
              <span v-if="isSubmitting" class="loading loading-spinner loading-xs"></span>
              <span>สมัครสมาชิก</span>
            </button>
          </div>
        </form>
        
        <div class="text-center mt-4 text-xs sm:text-sm text-slate-500">
          มีบัญชีอยู่แล้ว? <router-link to="/login" class="text-indigo-600 font-semibold hover:underline">เข้าสู่ระบบที่นี่</router-link>
        </div>
      </div>
    </div>
  </div>
</template>