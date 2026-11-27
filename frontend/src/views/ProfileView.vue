<script setup>
import { ref, onMounted } from 'vue';
import { useAuthStore } from '../stores/auth';
import { useRouter } from 'vue-router';

const authStore = useAuthStore();
const router = useRouter();

const formData = ref({
  full_name: '',
  phone: '',
  address: ''
});

const isLoading = ref(true);
const isSaving = ref(false);
const successMessage = ref('');
const errorMessage = ref('');

onMounted(async () => {
  if (!authStore.isLoggedIn) {
    router.push('/login');
    return;
  }

  const user = await authStore.fetchProfile();
  if (user) {
    formData.value = {
      full_name: user.full_name || '',
      phone: user.phone || '',
      address: user.address || ''
    };
  }
  isLoading.value = false;
});

const handleSaveProfile = async () => {
  isSaving.value = true;
  successMessage.value = '';
  errorMessage.value = '';

  const res = await authStore.updateProfile(formData.value);
  if (res.success) {
    successMessage.value = res.message;
  } else {
    errorMessage.value = res.message;
  }
  isSaving.value = false;
};
</script>

<template>
  <div class="p-4 sm:p-6 max-w-3xl mx-auto">
    <div class="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">โปรไฟล์ลูกค้า</h1>
        <p class="text-xs sm:text-sm text-slate-500 mt-1">
          บันทึกชื่อ เบอร์โทร และที่อยู่จัดส่งไว้ล่วงหน้า เพื่อดึงข้อมูลอัตโนมัติในขั้นตอนชำระเงิน
        </p>
      </div>
      <router-link to="/" class="btn-ctx-neutral text-xs sm:text-sm px-4 py-2 rounded-xl self-start sm:self-auto">
        กลับหน้าแรก
      </router-link>
    </div>

    <div v-if="isLoading" class="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
      <span class="loading loading-spinner loading-lg text-primary"></span>
      <p class="text-sm text-slate-500 mt-2">กำลังโหลดข้อมูลโปรไฟล์...</p>
    </div>

    <div v-else class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <!-- ส่วนหัวข้อมูลบัญชี -->
      <div class="p-5 sm:p-6 bg-slate-50 border-b border-slate-200 flex items-center gap-4">
        <div class="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-primary text-white flex items-center justify-center text-xl font-extrabold shadow-md">
          {{ (authStore.user?.username || 'U').charAt(0).toUpperCase() }}
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-lg font-bold text-slate-900 truncate">{{ authStore.user?.username }}</h2>
            <span class="badge badge-sm bg-emerald-100 text-emerald-700 border-emerald-200 font-semibold">
              {{ authStore.isAdmin ? 'Admin' : 'สมาชิก' }}
            </span>
          </div>
          <p class="text-xs sm:text-sm text-slate-500 truncate">{{ authStore.user?.email }}</p>
        </div>
      </div>

      <!-- ฟอร์มแก้ไขข้อมูลจัดส่ง -->
      <form @submit.prevent="handleSaveProfile" class="p-5 sm:p-6 space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="form-control">
            <label class="label py-1">
              <span class="label-text font-semibold text-slate-700">ชื่อ-นามสกุล ผู้รับสินค้า</span>
            </label>
            <input
              type="text"
              v-model="formData.full_name"
              placeholder="เช่น สมชาย ใจดี"
              class="input input-bordered w-full text-sm bg-white focus:border-indigo-500"
            />
          </div>

          <div class="form-control">
            <label class="label py-1">
              <span class="label-text font-semibold text-slate-700">เบอร์โทรศัพท์ติดต่อ</span>
            </label>
            <input
              type="text"
              v-model="formData.phone"
              placeholder="เช่น 081-234-5678"
              class="input input-bordered w-full text-sm bg-white focus:border-indigo-500"
            />
          </div>
        </div>

        <div class="form-control">
          <label class="label py-1">
            <span class="label-text font-semibold text-slate-700">ที่อยู่จัดส่งเริ่มต้น</span>
          </label>
          <textarea
            v-model="formData.address"
            rows="3"
            placeholder="บ้านเลขที่, หมู่, อาคาร/หมู่บ้าน, ซอย, ถนน, ตำบล/แขวง, อำเภอ/เขต, จังหวัด, รหัสไปรษณีย์"
            class="textarea textarea-bordered w-full text-sm bg-white focus:border-indigo-500 leading-relaxed"
          ></textarea>
        </div>

        <div v-if="successMessage" class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs sm:text-sm font-semibold">
          {{ successMessage }}
        </div>
        <div v-if="errorMessage" class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold">
          {{ errorMessage }}
        </div>

        <div class="pt-3 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p class="text-xs text-slate-400">
            ข้อมูลนี้จะถูกกรอกให้อัตโนมัติเมื่อคุณเข้าสู่หน้าชำระเงิน
          </p>
          <button
            type="submit"
            :disabled="isSaving"
            class="btn-ctx-success px-6 py-2.5 rounded-xl text-sm w-full sm:w-auto flex items-center justify-center gap-2"
          >
            <span v-if="isSaving" class="loading loading-spinner loading-xs"></span>
            บันทึกข้อมูลโปรไฟล์
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
