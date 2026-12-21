import { type ActivityEntry, type ContentItem } from '../types/content';
import { addDays, toISODate } from '../utils/date';

export function buildSeedItems(): ContentItem[] {
  const today = new Date();
  const d = (offset: number) => toISODate(addDays(today, offset));

  return [
    {
      id: 'cnt-seed-1',
      title: '5 Kebiasaan Pagi yang Bikin Tim Konten Lebih Fokus',
      description:
        'Carousel praktis berisi rutinitas 30 menit pertama sebelum membuka media sosial agar riset dan penulisan draft lebih terarah.',
      category: 'Edukasi',
      platform: 'Instagram',
      format: 'Carousel',
      audience: 'Social media specialist & kreator konten',
      hook: 'Baru jam 9 pagi, tapi ide sudah habis? Coba cek 1 kebiasaan kecil ini.',
      caption:
        'Bukan soal kerja lebih lama, tapi menjaga energi kreatif sejak pagi. Simpan postingan ini buat evaluasi alur kerja minggu depan.',
      notes: 'Siapkan 7 slide dengan palet putih-biru dan tipografi besar.',
      publicationDate: d(1),
      publicationTime: '09:00',
      status: 'Siap Publikasi',
      createdAt: d(-5),
    },
    {
      id: 'cnt-seed-2',
      title: 'Di Balik Layar Menyusun Kalender Konten 1 Bulan dalam 2 Jam',
      description:
        'Video pendek yang menunjukkan proses pengelompokan pilar konten, penentuan jadwal rutin, hingga evaluasi performa bulanan.',
      category: 'Tips & Trik',
      platform: 'TikTok',
      format: 'Video Pendek',
      audience: 'UMKM & tim pemasaran digital',
      hook: 'Berhenti mikir "hari ini mau posting apa?" setiap pagi.',
      caption:
        'Rahasia tim yang konsisten posting bukan karena selalu punya ide dadakan, tapi karena punya sistem penjadwalan yang rapi.',
      notes: 'Rekam layar laptop sambil voice-over natural durasi 45 detik.',
      publicationDate: d(2),
      publicationTime: '18:30',
      status: 'Dalam Produksi',
      createdAt: d(-4),
    },
    {
      id: 'cnt-seed-3',
      title: 'Studi Kasus: Konsistensi 3x Seminggu Menaikkan Jangkauan Organik',
      description:
        'Ringkasan data internal selama 90 hari membandingkan jadwal acak dengan kalender editorial terjadwal.',
      category: 'Studi Kasus',
      platform: 'LinkedIn',
      format: 'Infografis',
      audience: 'Brand manager & kepala komunikasi',
      hook: 'Kami berhenti posting tiap hari — dan justru engagement naik lebih stabil.',
      caption:
        'Kualitas perencanaan mengalahkan kuantitas tanpa arah. Bagaimana pola jadwal tim Anda bulan ini?',
      notes: 'Verifikasi angka perbandingan kuartal terakhir sebelum desain final.',
      publicationDate: d(4),
      publicationTime: '10:00',
      status: 'Siap Publikasi',
      createdAt: d(-6),
    },
    {
      id: 'cnt-seed-4',
      title: 'Template Brief Konten 1 Halaman untuk Kolaborasi Tim',
      description:
        'Artikel blog beserta poin utama yang wajib ada dalam brief agar penulis, desainer, dan editor satu visi.',
      category: 'Informasi',
      platform: 'Blog',
      format: 'Artikel',
      audience: 'Tim komunikasi & manajer proyek',
      hook: 'Revisi berulang biasanya bukan karena desain kurang bagus, tapi brief yang belum jelas.',
      caption:
        'Gunakan struktur brief ringkas ini sebelum mulai produksi agar waktu review jauh lebih hemat.',
      notes: 'Sertakan tautan unduhan checklist PDF di bagian akhir artikel.',
      publicationDate: d(6),
      publicationTime: '13:00',
      status: 'Draft',
      createdAt: d(-3),
    },
    {
      id: 'cnt-seed-5',
      title: 'Promo Akhir Bulan: Workshop Perencanaan Konten Terpadu',
      description:
        'Pengumuman pendaftaran kelas praktik penyusunan kalender editorial dan pemanfaatan AI untuk riset ide.',
      category: 'Promosi',
      platform: 'Instagram',
      format: 'Reels',
      audience: 'Pemilik bisnis & freelancer konten',
      hook: 'Slot gelombang kedua tinggal sedikit — daftar sebelum Jumat ini.',
      caption:
        'Selama 2 sesi praktik, kita bangun bank ide dan jadwal 30 hari siap jalan bersama. Cek tautan di bio untuk pendaftaran.',
      notes: 'Pastikan link pendaftaran dan kode early-bird sudah aktif.',
      publicationDate: d(8),
      publicationTime: '19:00',
      status: 'Ide',
      createdAt: d(-2),
    },
    {
      id: 'cnt-seed-6',
      title: 'Tanya Audiens: Format Konten Apa yang Paling Membantu Bulan Ini?',
      description:
        'Polling interaktif di Story untuk mengumpulkan masukan langsung topik dan format yang paling dibutuhkan audiens.',
      category: 'Engagement',
      platform: 'Instagram',
      format: 'Story',
      audience: 'Pengikut aktif & komunitas brand',
      hook: 'Bantu kami menentukan topik bulan depan dalam 1 klik.',
      caption:
        'Pilih format favorit Anda: Carousel mendalam, Video tutorial singkat, atau Studi kasus nyata?',
      notes: 'Rekap hasil polling untuk bahan bank ide periode berikutnya.',
      publicationDate: d(-1),
      publicationTime: '12:00',
      status: 'Sudah Dipublikasikan',
      createdAt: d(-8),
    },
    {
      id: 'cnt-seed-7',
      title: 'Nilai Brand Kami: Mengapa Transparansi Data Itu Penting',
      description:
        'Postingan branding ringan menceritakan prinsip kerja tim saat memilih topik edukasi dibanding tren sesaat.',
      category: 'Branding',
      platform: 'LinkedIn',
      format: 'Single Post',
      audience: 'Klien potensial & mitra bisnis',
      hook: 'Tidak semua tren perlu diikuti oleh brand Anda.',
      caption:
        'Kepercayaan dibangun dari konsistensi informasi yang akurat dan relevan bagi pembaca.',
      notes: 'Sudah ditinjau pimpinan redaksi dan dijadwalkan tepat waktu.',
      publicationDate: d(-3),
      publicationTime: '08:30',
      status: 'Sudah Dipublikasikan',
      createdAt: d(-10),
    },
    {
      id: 'cnt-seed-8',
      title: 'Cara Mengubah 1 Artikel Panjang Menjadi 5 Konten Berbeda',
      description:
        'Ide repurposing konten agar 1 riset mendalam bisa hidup di LinkedIn, Instagram Carousel, Thread X, hingga Newsletter.',
      category: 'Edukasi',
      platform: 'X / Twitter',
      format: 'Thread',
      audience: 'Content strategist & penulis independen',
      hook: 'Satu artikel yang bagus terlalu sayang jika hanya dibagikan sekali.',
      caption:
        'Pecah satu ide besar menjadi potongan mikro sesuai karakter masing-masing platform.',
      notes: 'Belum dijadwalkan; cocok untuk mengisi minggu ketiga.',
      publicationDate: '',
      publicationTime: '',
      status: 'Ide',
      createdAt: d(-1),
    },
    {
      id: 'cnt-seed-9',
      title: 'Ringkasan Berita & Tren Komunikasi Digital Pekan Ini',
      description:
        'Edisi newsletter mingguan yang merangkum tiga perubahan algoritma dan contoh kampanye menarik dari industri lokal.',
      category: 'Informasi',
      platform: 'Newsletter',
      format: 'Newsletter',
      audience: 'Pelanggan email & praktisi komunikasi',
      hook: '3 hal penting minggu ini yang perlu diketahui tim konten Anda.',
      caption:
        'Baca ringkasan 4 menit tanpa jargon berlebihan — langsung ke hal yang bisa diterapkan.',
      notes: 'Kurasi tautan sumber resmi sebelum pengiriman pagi.',
      publicationDate: d(3),
      publicationTime: '07:30',
      status: 'Dalam Produksi',
      createdAt: d(-2),
    },
  ];
}

export function buildSeedActivity(): ActivityEntry[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

  return [
    {
      id: 'act-seed-1',
      action: 'status',
      title: '5 Kebiasaan Pagi yang Bikin Tim Konten Lebih Fokus',
      detail: 'Status diperbarui menjadi Siap Publikasi',
      timestamp: hoursAgo(2),
    },
    {
      id: 'act-seed-2',
      action: 'scheduled',
      title: 'Di Balik Layar Menyusun Kalender Konten 1 Bulan dalam 2 Jam',
      detail: 'Dijadwalkan untuk TikTok pukul 18:30',
      timestamp: hoursAgo(6),
    },
    {
      id: 'act-seed-3',
      action: 'created',
      title: 'Cara Mengubah 1 Artikel Panjang Menjadi 5 Konten Berbeda',
      detail: 'Ditambahkan ke Bank Ide Konten',
      timestamp: hoursAgo(20),
    },
    {
      id: 'act-seed-4',
      action: 'status',
      title: 'Tanya Audiens: Format Konten Apa yang Paling Membantu Bulan Ini?',
      detail: 'Status diperbarui menjadi Sudah Dipublikasikan',
      timestamp: hoursAgo(26),
    },
  ];
}
