<script setup>
definePageMeta({
  name: "admin-video-settings",
  middleware: ['auth'],
})
</script>

<template>
  <AdminMasterPage>
    <template #breadcrumb-actions>
      <button
        type="button"
        class="shrink-0 h-9 rounded-xl bg-white px-3.5 text-xs font-semibold text-gray-700 ring-1 ring-gray-200/80 hover:bg-zinc-50 disabled:opacity-50 dark:bg-gray-900 dark:text-gray-200 dark:ring-gray-700"
        :disabled="saving || loading"
        @click="resetDefaults"
      >
        بازنشانی پیش‌فرض‌ها
      </button>
      <button
        type="button"
        class="shrink-0 h-9 rounded-xl bg-amber-400 px-4 text-xs font-bold text-gray-900 hover:bg-amber-300 disabled:opacity-50"
        :disabled="saving || loading || !canUpdate"
        @click="save"
      >
        {{ saving ? "در حال ذخیره..." : "ذخیره تنظیمات" }}
      </button>
    </template>

    <div class="relative mx-auto max-w-5xl min-h-[420px] space-y-5">
      <LoadingComponent v-if="loading" />

      <div v-if="error" class="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">{{ error }}</div>
      <div v-if="success" class="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">{{ success }}</div>

      <template v-if="!loading">
        <!-- Header Banner + Live Summary -->
        <section class="rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-5 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span class="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300 mb-2">
                تنظیمات مرکزی ذخیره و پردازش رسانه
              </span>
              <h2 class="text-base font-bold text-gray-900 dark:text-white">مدیریت پیش‌فرض‌های ویدیو، تریلر، پیوست‌ها و دسترسی مدرسان</h2>
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                کنترل کامل محل ذخیره‌سازی داده‌های دوره‌ها و اپیزودها، کیفیت‌های پیش‌فرض، واترمارک برند و محدودیت‌های مدرسان.
              </p>
            </div>
          </div>

          <!-- Quick Overview Pills -->
          <div class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div class="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2.5">
              <span class="block text-[10px] font-semibold text-gray-400">دیسک ویدیو</span>
              <span class="mt-0.5 block text-xs font-bold text-gray-900 dark:text-white uppercase">{{ processOptions.storage_disk || 'dl' }}</span>
            </div>
            <div class="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2.5">
              <span class="block text-[10px] font-semibold text-gray-400">پردازشگر پیش‌فرض</span>
              <span class="mt-0.5 block text-xs font-bold text-gray-900 dark:text-white">{{ processingMode === 'local' ? 'اپ محلی' : 'سرور ورکر' }}</span>
            </div>
            <div class="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2.5">
              <span class="block text-[10px] font-semibold text-gray-400">دیسک پیوست‌ها</span>
              <span class="mt-0.5 block text-xs font-bold text-gray-900 dark:text-white uppercase">{{ attachmentStorageDisk }}</span>
            </div>
            <div class="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2.5">
              <span class="block text-[10px] font-semibold text-gray-400">واترمارک</span>
              <span class="mt-0.5 block text-xs font-bold text-gray-900 dark:text-white truncate">
                {{ processOptions.watermark?.enabled ? (processOptions.watermark?.type === 'image' ? 'تصویری' : (processOptions.watermark?.text || 'zanburak.ir')) : 'غیرفعال' }}
              </span>
            </div>
          </div>

          <!-- Section Tabs -->
          <div class="mt-4 flex flex-wrap gap-2 border-t border-gray-100 dark:border-gray-800 pt-4">
            <button
              v-for="tab in tabs"
              :key="tab.id"
              type="button"
              class="rounded-xl px-4 py-2 text-xs font-bold transition duration-200"
              :class="activeTab === tab.id
                ? 'bg-amber-400 text-gray-900 shadow-sm'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'"
              @click="activeTab = tab.id"
            >
              {{ tab.label }}
            </button>
          </div>
        </section>

        <!-- TAB 1: Episode Video & Watermark Defaults -->
        <div v-show="activeTab === 'episode'" class="space-y-4">
          <!-- Default Processing Mode -->
          <section class="rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-4 shadow-sm">
            <div class="mb-3">
              <h4 class="text-sm font-bold text-gray-900 dark:text-white">شیوه پردازش پیش‌فرض اپیزودها</h4>
              <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">حالت پیش‌فرض هنگام باز شدن صفحه ایجاد یا ویرایش اپیزود</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                class="rounded-xl border px-3.5 py-3 text-start transition duration-200"
                :class="processingMode === 'local'
                  ? 'border-yellow-400 bg-yellow-400/10 shadow-sm ring-1 ring-yellow-400/30'
                  : 'border-gray-200 dark:border-gray-700 hover:border-yellow-400/50'"
                @click="processingMode = 'local'"
              >
                <span class="block text-xs font-bold text-gray-900 dark:text-white">پردازش محلی (Local Video Processor)</span>
                <span class="mt-0.5 block text-[10.5px] text-gray-500 dark:text-gray-400">تبدیل کیفیت‌ها روی کامپیوتر کاربر و آپلود مستقیم خروجی</span>
              </button>
              <button
                type="button"
                class="rounded-xl border px-3.5 py-3 text-start transition duration-200"
                :class="processingMode === 'server'
                  ? 'border-yellow-400 bg-yellow-400/10 shadow-sm ring-1 ring-yellow-400/30'
                  : 'border-gray-200 dark:border-gray-700 hover:border-yellow-400/50'"
                @click="processingMode = 'server'"
              >
                <span class="block text-xs font-bold text-gray-900 dark:text-white">پردازش روی سرور ورکر</span>
                <span class="mt-0.5 block text-[10.5px] text-gray-500 dark:text-gray-400">آپلود ویدیوی خام روی سرور و پردازش در صف ورکر</span>
              </button>
            </div>
          </section>

          <!-- Existing Saved Default Watermark Image Notice -->
          <section
            v-if="existingWatermarkImageUrl && !watermarkFile && !removeWatermarkImage"
            class="rounded-2xl border border-amber-300/60 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div class="flex items-center gap-3">
              <img :src="existingWatermarkImageUrl" alt="Default Watermark" class="h-12 w-auto rounded-lg border border-amber-200 dark:border-amber-800 bg-black/80 p-1 object-contain" />
              <div>
                <p class="text-xs font-bold text-gray-900 dark:text-white">تصویر واترمارک پیش‌فرض ذخیره شده</p>
                <p class="text-[11px] text-gray-500 dark:text-gray-400">در صورت انتخاب نوع «تصویر» و آپلود نکردن فایل جدید، از این تصویر استفاده می‌شود.</p>
              </div>
            </div>
            <button
              type="button"
              class="rounded-xl bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-500/20 transition"
              @click="removeWatermarkImage = true"
            >
              حذف تصویر فعلی
            </button>
          </section>

          <!-- Exact Copy of Episode Edit VideoProcessOptions -->
          <VideoProcessOptions
            v-model="processOptions"
            v-model:watermark-file="watermarkFile"
            :is-settings-page="true"
            :can-manage-advanced="true"
            :existing-watermark-image-url="existingWatermarkImageUrl"
          />
        </div>

        <!-- TAB 2: Course Trailer & Storage Locations -->
        <div v-show="activeTab === 'course'" class="space-y-4">
          <section class="rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-4 shadow-sm space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h4 class="text-sm font-bold text-gray-900 dark:text-white">پردازش خودکار تریلر دوره</h4>
                <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">آیا هنگام ایجاد یا ویرایش دوره، گزینه پردازش HLS و واترمارک برای تریلر به صورت پیش‌فرض فعال باشد؟</p>
              </div>
              <AdminToggleSwitch v-model="trailerProcessEnabled" size="sm" />
            </div>

            <div class="pt-3 border-t border-gray-100 dark:border-gray-800">
              <h4 class="text-xs font-bold text-gray-900 dark:text-white mb-2">مقصد ذخیره پیش‌فرض تریلر دوره</h4>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  v-for="t in videoDisks"
                  :key="`trailer-${t.id}`"
                  type="button"
                  class="rounded-xl border px-3 py-2.5 text-start transition duration-200"
                  :class="trailerStorageDisk === t.id
                    ? 'border-yellow-400 bg-yellow-400/10 shadow-sm ring-1 ring-yellow-400/30'
                    : 'border-gray-200 dark:border-gray-700 hover:border-yellow-400/50'"
                  @click="trailerStorageDisk = t.id"
                >
                  <span class="block text-xs font-bold text-gray-900 dark:text-white">{{ t.name }}</span>
                  <span class="mt-0.5 block text-[10px] text-gray-500 dark:text-gray-400">{{ t.label }}</span>
                </button>
              </div>
            </div>
          </section>

          <section class="rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-4 shadow-sm space-y-4">
            <div>
              <h4 class="text-sm font-bold text-gray-900 dark:text-white">محل ذخیره پوستر و تصاویر دوره</h4>
              <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">تعیین دیسک پیش‌فرض برای ذخیره تصویر شاخص (پوستر) دوره‌ها</p>
              <div class="mt-2.5 grid grid-cols-1 sm:grid-cols-4 gap-2">
                <button
                  v-for="t in allDisks"
                  :key="`poster-${t.id}`"
                  type="button"
                  class="rounded-xl border px-3 py-2.5 text-start transition duration-200"
                  :class="posterStorageDisk === t.id
                    ? 'border-yellow-400 bg-yellow-400/10 shadow-sm ring-1 ring-yellow-400/30'
                    : 'border-gray-200 dark:border-gray-700 hover:border-yellow-400/50'"
                  @click="posterStorageDisk = t.id"
                >
                  <span class="block text-xs font-bold text-gray-900 dark:text-white">{{ t.name }}</span>
                  <span class="mt-0.5 block text-[10px] text-gray-500 dark:text-gray-400">{{ t.label }}</span>
                </button>
              </div>
            </div>

            <div class="pt-3 border-t border-gray-100 dark:border-gray-800">
              <h4 class="text-sm font-bold text-gray-900 dark:text-white">محل ذخیره فایل‌های پیوست (دوره و اپیزود)</h4>
              <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">فایل‌های PDF، ZIP، تمرین‌ها و پیوست‌های جلسات و دوره‌ها در کدام دیسک ذخیره شوند</p>
              <div class="mt-2.5 grid grid-cols-1 sm:grid-cols-4 gap-2">
                <button
                  v-for="t in allDisks"
                  :key="`att-${t.id}`"
                  type="button"
                  class="rounded-xl border px-3 py-2.5 text-start transition duration-200"
                  :class="attachmentStorageDisk === t.id
                    ? 'border-yellow-400 bg-yellow-400/10 shadow-sm ring-1 ring-yellow-400/30'
                    : 'border-gray-200 dark:border-gray-700 hover:border-yellow-400/50'"
                  @click="attachmentStorageDisk = t.id"
                >
                  <span class="block text-xs font-bold text-gray-900 dark:text-white">{{ t.name }}</span>
                  <span class="mt-0.5 block text-[10px] text-gray-500 dark:text-gray-400">{{ t.label }}</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        <!-- TAB 3: File Size Limits & Extensions -->
        <div v-show="activeTab === 'limits'" class="space-y-4">
          <section class="rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-4 shadow-sm space-y-4">
            <div>
              <h4 class="text-sm font-bold text-gray-900 dark:text-white">محدودیت حجم فایل‌ها (مگابایت)</h4>
              <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">حداکثر حجم مجاز برای آپلود در صفحات ایجاد و ویرایش دوره و اپیزود</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div class="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                <label class="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">حداکثر حجم ویدیو اپیزود (MB)</label>
                <input v-model.number="maxVideoSizeMb" type="number" min="10" max="51200" dir="ltr" class="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-transparent px-3 py-2 text-sm font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
              <div class="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                <label class="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">حداکثر حجم تریلر دوره (MB)</label>
                <input v-model.number="maxTrailerSizeMb" type="number" min="10" max="10240" dir="ltr" class="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-transparent px-3 py-2 text-sm font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
              <div class="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                <label class="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">حداکثر حجم پیوست‌ها (MB)</label>
                <input v-model.number="maxAttachmentSizeMb" type="number" min="1" max="5120" dir="ltr" class="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-transparent px-3 py-2 text-sm font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
              <div class="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                <label class="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">حداکثر حجم پوستر دوره (MB)</label>
                <input v-model.number="maxPosterSizeMb" type="number" min="1" max="100" dir="ltr" class="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-transparent px-3 py-2 text-sm font-bold text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
            </div>
          </section>

          <section class="rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-4 shadow-sm space-y-4">
            <div>
              <h4 class="text-sm font-bold text-gray-900 dark:text-white">فرمت‌ها و پسوندهای مجاز</h4>
              <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">پسوندهای مجاز را با کاما (,) از هم جدا کنید</p>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div class="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                <label class="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">پسوندهای مجاز ویدیو و تریلر</label>
                <input v-model="allowedVideoExtsText" type="text" dir="ltr" placeholder=".mp4, .mkv, .mov, .webm" class="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-transparent px-3 py-2 text-xs font-mono text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
              <div class="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                <label class="block text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">پسوندهای مجاز فایل‌های پیوست</label>
                <input v-model="allowedAttachExtsText" type="text" dir="ltr" placeholder=".pdf, .zip, .txt, .png, .jpg" class="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-transparent px-3 py-2 text-xs font-mono text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
            </div>
          </section>
        </div>

        <!-- TAB 4: Instructor Permissions & Locks -->
        <div v-show="activeTab === 'instructor'" class="space-y-4">
          <section class="rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-4 shadow-sm space-y-4">
            <div>
              <h4 class="text-sm font-bold text-gray-900 dark:text-white">محدودیت‌های مدرس در صفحات ایجاد و ویرایش دوره / اپیزود</h4>
              <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">تعیین کنید کدام تنظیمات برای مدرسان قفل باشد تا فقط از پیش‌فرض‌های تعریف‌شده بالا استفاده کنند.</p>
            </div>

            <div class="flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 dark:border-gray-700/80 p-3">
              <div>
                <p class="text-xs font-bold text-gray-900 dark:text-white">قفل کردن مقصد ذخیره روی دیسک پیش‌فرض (DL)</p>
                <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">مدرس گزینه‌های استاتیک و مدیا را نبیند و فقط روی دیسک پیش‌فرض آپلود کند.</p>
              </div>
              <AdminToggleSwitch v-model="instructorLockStorage" size="sm" />
            </div>

            <div class="flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 dark:border-gray-700/80 p-3">
              <div>
                <p class="text-xs font-bold text-gray-900 dark:text-white">قفل کردن پردازشگر روی حالت پیش‌فرض (اپ محلی)</p>
                <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">مدرس امکان تغییر بین پردازشگر محلی و سرور ورکر را نداشته باشد.</p>
              </div>
              <AdminToggleSwitch v-model="instructorLockMode" size="sm" />
            </div>

            <div class="flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 dark:border-gray-700/80 p-3">
              <div>
                <p class="text-xs font-bold text-gray-900 dark:text-white">قفل کردن تنظیمات واترمارک روی پیش‌فرض سایت</p>
                <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">واترمارک پیش‌فرض (مثلاً zanburak.ir زرد رنگ) به صورت اجباری اعمال شود و قابل تغییر نباشد.</p>
              </div>
              <AdminToggleSwitch v-model="instructorLockWatermark" size="sm" />
            </div>
          </section>
        </div>
      </template>
    </div>
  </AdminMasterPage>
</template>

<script>
import AdminMasterPage from "@/views/page/admin/layouts/AdminMasterPage.vue";
import AdminToggleSwitch from "@/views/components/admin/AdminToggleSwitch.vue";
import VideoProcessOptions from "@/views/components/admin/VideoProcessOptions.vue";
import LoadingComponent from "@/views/components/LoadingComponent.vue";
import axiosInstance from "@/store/axiosInstance";
import { defaultWatermarkOptions } from "@/utils/videoProcessOptions.js";
import { toast } from "vue3-toastify";

export default {
  components: {
    AdminMasterPage,
    AdminToggleSwitch,
    VideoProcessOptions,
    LoadingComponent,
  },
  computed: {
    canUpdate() {
      return this.$can ? this.$can('video.settings.update') : false;
    },
  },
  data() {
    return {
      loading: true,
      saving: false,
      error: "",
      success: "",
      activeTab: "episode",
      tabs: [
        { id: "episode", label: "ویدیوی اپیزود و واترمارک" },
        { id: "course", label: "تریلر، پوستر و پیوست‌ها" },
        { id: "limits", label: "حجم و فرمت‌های مجاز" },
        { id: "instructor", label: "محدودیت‌های مدرس" },
      ],
      videoDisks: [
        { id: "dl", name: "دانلود (DL)", label: "dl.zanburak.ir" },
        { id: "static", name: "استاتیک", label: "static.zanburak.ir" },
        { id: "media", name: "محلی ورکر", label: "media" },
      ],
      allDisks: [
        { id: "public", name: "دیسک عمومی", label: "public (سرور اصلی)" },
        { id: "dl", name: "دانلود (DL)", label: "dl.zanburak.ir" },
        { id: "static", name: "استاتیک", label: "static.zanburak.ir" },
        { id: "media", name: "محلی ورکر", label: "media" },
      ],
      processingMode: "local",
      watermarkFile: null,
      existingWatermarkImageUrl: "",
      removeWatermarkImage: false,
      trailerProcessEnabled: false,
      trailerStorageDisk: "dl",
      posterStorageDisk: "public",
      attachmentStorageDisk: "dl",
      instructorLockStorage: true,
      instructorLockMode: true,
      instructorLockWatermark: true,
      maxVideoSizeMb: 2048,
      maxTrailerSizeMb: 500,
      maxAttachmentSizeMb: 200,
      maxPosterSizeMb: 10,
      allowedVideoExtsText: ".mp4, .mkv, .mov, .webm",
      allowedAttachExtsText: ".pdf, .txt, .zip, .csv, .png, .jpg, .jpeg, .doc, .docx, .xls, .xlsx, .ppt, .pptx",
      processOptions: {
        outputs: ["stream"],
        stream_qualities: [720, 480],
        download_qualities: [],
        qualities: [720, 480],
        storage_disk: "dl",
        thumbnails_enabled: false,
        watermark: defaultWatermarkOptions(),
      },
    };
  },
  mounted() {
    document.title = "تنظیمات ویدیو و رسانه‌ها";
    this.fetchSettings();
  },
  methods: {
    async fetchSettings() {
      this.loading = true;
      this.error = "";
      try {
        const res = await axiosInstance.get("admin/video-settings");
        const s = res.data?.settings;
        if (s) {
          this.applyFromServer(s);
        }
      } catch (e) {
        this.error = e?.response?.data?.message || "خطا در دریافت تنظیمات ویدیو.";
      } finally {
        this.loading = false;
      }
    },
    applyFromServer(s) {
      this.processingMode = s.default_processing_mode || "local";
      this.existingWatermarkImageUrl = s.watermark_image_url || "";
      this.removeWatermarkImage = false;
      this.watermarkFile = null;
      this.trailerProcessEnabled = !!s.default_trailer_process_enabled;
      this.trailerStorageDisk = s.default_trailer_storage_disk || "dl";
      this.posterStorageDisk = s.default_poster_storage_disk || "public";
      this.attachmentStorageDisk = s.default_attachment_storage_disk || "dl";
      this.instructorLockStorage = s.instructor_lock_storage !== false;
      this.instructorLockMode = s.instructor_lock_mode !== false;
      this.instructorLockWatermark = s.instructor_lock_watermark !== false;
      this.maxVideoSizeMb = Number(s.max_video_size_mb || 2048);
      this.maxTrailerSizeMb = Number(s.max_trailer_size_mb || 500);
      this.maxAttachmentSizeMb = Number(s.max_attachment_size_mb || 200);
      this.maxPosterSizeMb = Number(s.max_poster_size_mb || 10);
      this.allowedVideoExtsText = Array.isArray(s.allowed_video_extensions) ? s.allowed_video_extensions.join(", ") : ".mp4, .mkv, .mov, .webm";
      this.allowedAttachExtsText = Array.isArray(s.allowed_attachment_extensions) ? s.allowed_attachment_extensions.join(", ") : ".pdf, .txt, .zip";
      this.processOptions = {
        outputs: Array.isArray(s.default_outputs) && s.default_outputs.length ? s.default_outputs : ["stream"],
        stream_qualities: Array.isArray(s.default_stream_qualities) ? s.default_stream_qualities : [720, 480],
        download_qualities: Array.isArray(s.default_download_qualities) ? s.default_download_qualities : [],
        qualities: Array.isArray(s.default_stream_qualities) ? s.default_stream_qualities : [720, 480],
        storage_disk: s.default_storage_disk || "dl",
        thumbnails_enabled: !!s.default_thumbnails_enabled,
        watermark: {
          ...defaultWatermarkOptions(),
          ...(s.default_watermark || {}),
        },
      };
    },
    resetDefaults() {
      this.processingMode = "local";
      this.watermarkFile = null;
      this.removeWatermarkImage = false;
      this.trailerProcessEnabled = false;
      this.trailerStorageDisk = "dl";
      this.posterStorageDisk = "public";
      this.attachmentStorageDisk = "dl";
      this.instructorLockStorage = true;
      this.instructorLockMode = true;
      this.instructorLockWatermark = true;
      this.maxVideoSizeMb = 2048;
      this.maxTrailerSizeMb = 500;
      this.maxAttachmentSizeMb = 200;
      this.maxPosterSizeMb = 10;
      this.allowedVideoExtsText = ".mp4, .mkv, .mov, .webm";
      this.allowedAttachExtsText = ".pdf, .txt, .zip, .csv, .png, .jpg, .jpeg, .doc, .docx, .xls, .xlsx, .ppt, .pptx";
      this.processOptions = {
        outputs: ["stream"],
        stream_qualities: [720, 480],
        download_qualities: [],
        qualities: [720, 480],
        storage_disk: "dl",
        thumbnails_enabled: false,
        watermark: defaultWatermarkOptions(),
      };
    },
    async save() {
      this.saving = true;
      this.error = "";
      this.success = "";
      try {
        const formData = new FormData();
        formData.append("default_storage_disk", this.processOptions.storage_disk || "dl");
        formData.append("default_processing_mode", this.processingMode || "local");
        formData.append("default_outputs", JSON.stringify(this.processOptions.outputs || ["stream"]));
        formData.append("default_stream_qualities", JSON.stringify(this.processOptions.stream_qualities || []));
        formData.append("default_download_qualities", JSON.stringify(this.processOptions.download_qualities || []));
        formData.append("default_thumbnails_enabled", this.processOptions.thumbnails_enabled ? "1" : "0");
        formData.append("default_watermark", JSON.stringify(this.processOptions.watermark || defaultWatermarkOptions()));
        formData.append("default_trailer_process_enabled", this.trailerProcessEnabled ? "1" : "0");
        formData.append("default_trailer_storage_disk", this.trailerStorageDisk || "dl");
        formData.append("default_poster_storage_disk", this.posterStorageDisk || "public");
        formData.append("default_attachment_storage_disk", this.attachmentStorageDisk || "dl");
        formData.append("instructor_lock_storage", this.instructorLockStorage ? "1" : "0");
        formData.append("instructor_lock_mode", this.instructorLockMode ? "1" : "0");
        formData.append("instructor_lock_watermark", this.instructorLockWatermark ? "1" : "0");
        formData.append("max_video_size_mb", String(this.maxVideoSizeMb || 2048));
        formData.append("max_trailer_size_mb", String(this.maxTrailerSizeMb || 500));
        formData.append("max_attachment_size_mb", String(this.maxAttachmentSizeMb || 200));
        formData.append("max_poster_size_mb", String(this.maxPosterSizeMb || 10));
        formData.append("allowed_video_extensions", this.allowedVideoExtsText || ".mp4, .mkv, .mov, .webm");
        formData.append("allowed_attachment_extensions", this.allowedAttachExtsText || ".pdf, .zip");
        if (this.removeWatermarkImage) {
          formData.append("remove_watermark_image", "1");
        }
        if (this.watermarkFile) {
          formData.append("watermark_image", this.watermarkFile);
        }

        const res = await axiosInstance.post("admin/video-settings", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        if (res.data?.settings) {
          this.applyFromServer(res.data.settings);
        }
        this.success = res.data?.message || "تنظیمات پیش‌فرض ویدیو و رسانه‌ها ذخیره شد.";
        toast.success(this.success, { rtl: localStorage.getItem("direction") === "rtl" });
      } catch (e) {
        this.error = e?.response?.data?.message || "خطا در ذخیره تنظیمات ویدیو.";
        toast.error(this.error, { rtl: localStorage.getItem("direction") === "rtl" });
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>
