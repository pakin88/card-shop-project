import { defineStore } from 'pinia';
import axios from 'axios';

const API_URL = 'https://card-shop-project.onrender.com';

const getLocalProfileKey = (userId) => `user_profile_${userId}`;

const mergeCachedProfile = (user) => {
  if (!user || !user.id) return user;
  try {
    const cached = JSON.parse(localStorage.getItem(getLocalProfileKey(user.id)) || 'null');
    if (!cached) return user;
    return {
      ...user,
      full_name: user.full_name || cached.full_name || '',
      phone: user.phone || cached.phone || '',
      address: user.address || cached.address || '',
      profile_image: user.profile_image || cached.profile_image || cached.avatar_url || ''
    };
  } catch {
    return user;
  }
};

const fileToDataUrl = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: mergeCachedProfile(JSON.parse(localStorage.getItem('user')) || null),
    token: localStorage.getItem('token') || null,
  }),
  getters: {
    isLoggedIn: (state) => !!state.token,
    isAdmin: (state) => state.user?.role === 'admin'
  },
  actions: {
    async login(email, password) {
      try {
        const res = await axios.post(`${API_URL}/api/auth/login`, { email, password });
        this.token = res.data.token;
        this.user = mergeCachedProfile(res.data.user);
        // บันทึกลงเครื่อง เวลารีเฟรชจะได้ไม่หลุดล็อกอิน
        localStorage.setItem('token', this.token);
        localStorage.setItem('user', JSON.stringify(this.user));
        return { success: true };
      } catch (error) {
        return { success: false, message: error.response?.data?.message || 'เกิดข้อผิดพลาด' };
      }
    },
    logout() {
      this.user = null;
      this.token = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
    async register(userData) {
      try {
        // ยิงไปที่ URL ของ Render เลย เพราะตอนนี้ระบบเราออนไลน์แล้ว
        const response = await axios.post(`${API_URL}/api/auth/register`, userData);
        return { success: true, message: response.data.message };
      } catch (error) {
        return { success: false, message: error.response?.data?.message || 'สมัครสมาชิกไม่สำเร็จ' };
      }
    },
    async fetchProfile() {
      if (!this.token) return null;
      try {
        const res = await axios.get(`${API_URL}/api/auth/profile`, {
          headers: { Authorization: `Bearer ${this.token}` }
        });
        if (res.data?.user) {
          this.user = mergeCachedProfile(res.data.user);
          localStorage.setItem('user', JSON.stringify(this.user));
          localStorage.setItem(getLocalProfileKey(this.user.id), JSON.stringify({
            full_name: this.user.full_name || '',
            phone: this.user.phone || '',
            address: this.user.address || '',
            profile_image: this.user.profile_image || ''
          }));
        }
        return this.user;
      } catch {
        // Fallback กรณี Backend ยังไม่ถูก Deploy endpoint ใหม่ ให้ใช้ข้อมูลจาก localStorage
        this.user = mergeCachedProfile(this.user);
        return this.user;
      }
    },
    async updateProfile(profileData, avatarFile = null) {
      if (!this.token || !this.user) {
        return { success: false, message: 'กรุณาเข้าสู่ระบบก่อน' };
      }

      let profileImageBase64 = this.user.profile_image || this.user.avatar_url || '';
      if (avatarFile) {
        try {
          profileImageBase64 = await fileToDataUrl(avatarFile);
        } catch {
          // ignore
        }
      } else if (typeof profileData.profile_image === 'string' && profileData.profile_image.startsWith('data:image')) {
        profileImageBase64 = profileData.profile_image;
      }

      const cleanProfile = {
        full_name: (profileData.full_name || '').trim(),
        phone: (profileData.phone || '').trim(),
        address: (profileData.address || '').trim(),
        profile_image: profileImageBase64
      };

      // บันทึกสำรองลง localStorage ทันทีเพื่อให้หน้า Checkout และ Navbar ดึงไปใช้ได้ตลอด
      localStorage.setItem(getLocalProfileKey(this.user.id), JSON.stringify(cleanProfile));
      this.user = { ...this.user, ...cleanProfile };
      localStorage.setItem('user', JSON.stringify(this.user));

      try {
        let payload;
        let headers = { Authorization: `Bearer ${this.token}` };

        if (avatarFile) {
          payload = new FormData();
          payload.append('full_name', cleanProfile.full_name);
          payload.append('phone', cleanProfile.phone);
          payload.append('address', cleanProfile.address);
          payload.append('profile_image', avatarFile);
          headers['Content-Type'] = 'multipart/form-data';
        } else {
          payload = {
            full_name: cleanProfile.full_name,
            phone: cleanProfile.phone,
            address: cleanProfile.address,
            ...(profileData.profile_image ? { profile_image: profileData.profile_image } : {})
          };
        }

        const res = await axios.put(`${API_URL}/api/auth/profile`, payload, { headers });
        if (res.data?.user) {
          this.user = { ...this.user, ...res.data.user };
          localStorage.setItem('user', JSON.stringify(this.user));
        }
        return { success: true, message: res.data?.message || 'บันทึกข้อมูลโปรไฟล์สำเร็จ!' };
      } catch (error) {
        if (error.response?.status === 404) {
          return { success: true, message: 'บันทึกข้อมูลและรูปโปรไฟล์ลงเครื่องเรียบร้อยแล้ว' };
        }
        return { success: false, message: error.response?.data?.message || 'บันทึกข้อมูลโปรไฟล์ไม่สำเร็จ' };
      }
    }
  }
});