# Geo Pharmacy — Offline Android APK (Capacitor + GitHub Actions)

এই প্রজেক্টটি দিয়ে আপনি **কোনো কম্পিউটার বা Android Studio ছাড়াই** সরাসরি GitHub থেকে আসল অফলাইন Android `.apk` ফাইল তৈরি করতে পারবেন।

## ফোন থেকে APK বানানোর ধাপসমূহ
১. এই ZIP ফাইলটি আনজিপ করে ভেতরের সব ফাইল (`.github/workflows/android-build.yml` সহ) আপনার GitHub রিপোজিটরি (`my-pharmacy-app`)-তে আপলোড করুন।
   - *গুরুত্বপূর্ণ:* GitHub ওয়েব ইন্টারফেসে সরাসরি হিডেন `.github` ফোল্ডার আপলোড না হলে **Add file → Create new file** করে ফাইলের নাম দিন `.github/workflows/android-build.yml` এবং ওই ফাইলের কোডটি পেস্ট করে কমিট করুন।
২. GitHub রিপোজিটরির **Actions** ট্যাবে যান।
৩. বাম দিক থেকে **Build Android APK** সিলেক্ট করুন এবং **Run workflow** চাপুন (অথবা নতুন পুশ করলেই অটোমেটিক চলবে)।
৪. বিল্ড শেষ হলে (প্রায় ৩-৫ মিনিট) নিচে **Artifacts** অংশ থেকে **`pharmacy-app-debug-apk`** ডাউনলোড করুন।
৫. ডাউনলোড করা ZIP আনজিপ করলে ভেতরে **`app-debug.apk`** পাবেন—এটি ফোনে ইনস্টল করুন!

## অফলাইনে যা কাজ করবে
- ইন্টারনেট বন্ধ থাকলেও অ্যাপ ১০০% ওপেন হবে (কোনো `ERR_INTERNET_DISCONNECTED` আসবে না)।
- ওষুধ, কাস্টমার, বিল এবং কয়েকটি কমপ্রেসড ছবি ফোনেই সেভ থাকবে।
- ইন্টারনেট ফিরে এলে লগইন করা অ্যাকাউন্টে অটোমেটিক Firebase-এ ব্যাকআপ সিঙ্ক হবে।

## Firebase টিপস
- Firebase Console → **Authentication → Settings → Authorized domains**-এ `localhost` যুক্ত আছে কি না দেখে নিন।
