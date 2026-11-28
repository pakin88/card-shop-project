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

const avatarFile = ref(null);
const avatarPreview = ref('');
const fileInputRef = ref(null);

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
    avatarPreview.value = user.profile_image || user.avatar_url || '';
  }
  isLoading.value = false;
});

const triggerFileSelect = () => {
  fileInputRef.value?.click();
};

// ย่อขนาดรูปภาพให้พอดีกับรูปโปรไฟล์ (ไม่เกิน 400x400px) เพื่อลดขนาดฐานข้อมูลและโหลดเร็ว
const compressAvatarImage = (file) => {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const maxDim = 400;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(objectUrl);
          if (blob) {
            resolve(new File([blob], 'profile.jpg', { type: 'image/jpeg' }));
          } else {
            resolve(file);
          }
        },
        'image/jpeg',
        0.85
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
};

const handleAvatarChange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    errorMessage.value = 'รองรับเฉพาะไฟล์รูปภาพ PNG, JPG, JPEG หรือ WEBP เท่านั้น';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    errorMessage.value = 'ขนาดรูปภาพต้องไม่เกิน 5MB';
    return;
  }

  errorMessage.value = '';
  const processedFile = await compressAvatarImage(file);
  avatarFile.value = processedFile;
  avatarPreview.value = URL.createObjectURL(processedFile);
};

const handleSaveProfile = async () => {
  isSaving.value = true;
  successMessage.value = '';
  errorMessage.value = '';

  const res = await authStore.updateProfile(formData.value, avatarFile.value);
  if (res.success) {
    successMessage.value = res.message;
    avatarFile.value = null;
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
          อัปโหลดรูปโปรไฟล์ และบันทึกชื่อ เบอร์โทร ที่อยู่จัดส่งไว้ล่วงหน้า เพื่อดึงข้อมูลอัตโนมัติในขั้นตอนชำระเงิน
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
      <!-- ส่วนหัวข้อมูลบัญชี + อัปโหลดรูปโปรไฟล์ -->
      <div class="p-5 sm:p-6 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <div 
            @click="triggerFileSelect"
            class="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-white shadow-md cursor-pointer group shrink-0 bg-gradient-to-tr from-indigo-600 to-primary flex items-center justify-center text-white text-2xl font-extrabold"
            title="คลิกเพื่อเปลี่ยนรูปโปรไฟล์"
          >
            <img 
              v-if="avatarPreview" 
              :src="avatarPreview" 
              alt="Profile Avatar" 
              class="w-full h-full object-cover"
            />
            <span v-else>{{ (authStore.user?.username || 'U').charAt(0).toUpperCase() }}</span>

            <div class="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
          </div>

          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="text-lg font-bold text-slate-900 truncate">{{ authStore.user?.username }}</h2>
              <span class="badge badge-sm bg-emerald-100 text-emerald-700 border-emerald-200 font-semibold">
                {{ authStore.isAdmin ? 'Admin' : 'สมาชิก' }}
              </span>
            </div>
            <p class="text-xs sm:text-sm text-slate-500 truncate">{{ authStore.user?.email }}</p>
            <p v-if="avatarFile" class="text-[11px] text-indigo-600 font-semibold mt-0.5">
              เลือกรูปใหม่แล้ว กด "บันทึกข้อมูลโปรไฟล์" เพื่อยืนยัน
            </p>
          </div>
        </div>

        <div class="shrink-0">
          <input 
            ref="fileInputRef"
            type="file" 
            accept=".png,.jpg,.jpeg,.webp" 
            class="hidden" 
            @change="handleAvatarChange"
          />
          <button 
            type="button" 
            @click="triggerFileSelect" 
            class="btn-ctx-info text-xs px-4 py-2 rounded-xl flex items-center gap-1.5"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>เปลี่ยนรูปโปรไฟล์</span>
          </button>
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
