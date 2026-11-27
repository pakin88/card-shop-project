const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ตรวจสอบและเพิ่มคอลัมน์ address ในตาราง users หากยังไม่มี
let addressColumnChecked = false;
async function ensureAddressColumn() {
    if (addressColumnChecked) return;
    try {
        await db.query('ALTER TABLE users ADD COLUMN address TEXT NULL');
    } catch (err) {
        // ข้ามหากมีคอลัมน์นี้อยู่แล้ว (ER_DUP_FIELDNAME)
    }
    addressColumnChecked = true;
}

// ฟังก์ชันสมัครสมาชิก
exports.register = async (req, res) => {
    try {
        const { username, email, password, full_name, phone } = req.body;

        // เช็คว่ามี email หรือ username นี้ในระบบหรือยัง
        const [existingUsers] = await db.query(
            'SELECT * FROM users WHERE email = ? OR username = ?', 
            [email, username]
        );
        
        if (existingUsers.length > 0) {
            return res.status(400).json({ message: 'อีเมลหรือชื่อผู้ใช้นี้ถูกใช้งานแล้ว' });
        }

        // เข้ารหัสผ่านก่อนบันทึกลงฐานข้อมูล
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // บันทึกข้อมูลลง Database
        const [result] = await db.query(
            'INSERT INTO users (username, email, password, full_name, phone, role) VALUES (?, ?, ?, ?, ?, ?)',
            [username, email, hashedPassword, full_name, phone, 'user'] // ค่าเริ่มต้นให้เป็น 'user'
        );

        res.status(201).json({ message: 'สมัครสมาชิกสำเร็จ!', userId: result.insertId });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดที่เซิร์ฟเวอร์' });
    }
};

// ฟังก์ชันเข้าสู่ระบบ
exports.login = async (req, res) => {
    try {
        await ensureAddressColumn();
        const { email, password } = req.body;

        // ค้นหา user จากอีเมล
        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        
        if (users.length === 0) {
            return res.status(401).json({ message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
        }

        const user = users[0];

        // ตรวจสอบรหัสผ่าน
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
        }

        // สร้าง JWT Token (แนบ id และ role ไปด้วย)
        const token = jwt.sign(
            { id: user.id, role: user.role },
            process.env.JWT_SECRET || 'my_vanguard_secret_key',
            { expiresIn: '365d' } // Token มีอายุ 365 วัน
        );

        res.json({
            message: 'เข้าสู่ระบบสำเร็จ',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                full_name: user.full_name || '',
                phone: user.phone || '',
                address: user.address || '',
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดที่เซิร์ฟเวอร์' });
    }
};

// ดึงข้อมูลโปรไฟล์ผู้ใช้ที่ล็อกอินอยู่
exports.getProfile = async (req, res) => {
    try {
        await ensureAddressColumn();
        const [users] = await db.query(
            'SELECT id, username, email, full_name, phone, address, role FROM users WHERE id = ?',
            [req.user.id]
        );
        if (users.length === 0) {
            return res.status(404).json({ message: 'ไม่พบข้อมูลผู้ใช้' });
        }
        res.json({ user: users[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลโปรไฟล์' });
    }
};

// อัปเดตข้อมูลโปรไฟล์ผู้ใช้ (ชื่อ-นามสกุล, เบอร์โทร, ที่อยู่จัดส่ง)
exports.updateProfile = async (req, res) => {
    try {
        await ensureAddressColumn();
        const { full_name, phone, address } = req.body;

        await db.query(
            'UPDATE users SET full_name = ?, phone = ?, address = ? WHERE id = ?',
            [full_name || '', phone || '', address || '', req.user.id]
        );

        const [users] = await db.query(
            'SELECT id, username, email, full_name, phone, address, role FROM users WHERE id = ?',
            [req.user.id]
        );

        res.json({
            message: 'บันทึกข้อมูลโปรไฟล์สำเร็จ!',
            user: users[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการอัปเดตโปรไฟล์' });
    }
};