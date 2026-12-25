// যদি অ্যাপের মূল ফাইল চালু না হয় (ফাইল অসম্পূর্ণ আপলোড হলে), পরিষ্কার বার্তা দেখায়।
setTimeout(function () {
  var a = document.getElementById('app');
  if (!window.__jnBoot && a && !a.firstChild) {
    a.className = 'bootfail';
    a.textContent = 'অ্যাপ চালু হয়নি। সম্ভবত কিছু ফাইল ঠিকমতো আপলোড হয়নি। সব ফাইল আবার আপলোড করে Private ট্যাবে খুলুন।';
  }
}, 4000);
