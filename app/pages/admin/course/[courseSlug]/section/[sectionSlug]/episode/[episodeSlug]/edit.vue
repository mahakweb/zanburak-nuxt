<script setup>
definePageMeta({
  name: "admin-episode-edit",
  middleware: ['auth'],
})
</script>
<template>
    <AdminMasterPage>
        <template #breadcrumb-actions>
            <router-link
                :to="{ name: 'admin-course-details', params: { courseSlug }, query: { section: 'episodes' } }"
                :class="BTN_SECONDARY"
            >
                <span class="flex items-center gap-1.5">
                    جلسات دوره
                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                </span>
            </router-link>
        </template>

        <div class="min-w-0">
            <LoadingComponent v-if="loading && !course" />

            <form v-else id="edit-episode-form" @submit.prevent="submit">
                <div class="grid grid-cols-1 lg:grid-cols-[14rem_minmax(0,1fr)] gap-4 items-start admin-form-layout">
                    <AdminFormStepperNav
                        :steps="FORM_STEPS"
                        :current-step="currentStep"
                        :footer-label="footerStepLabel"
                        :show-submit="currentStepId === 'confirm'"
                        :submit-loading="updateLoading"
                        submit-label="تایید و ذخیره جلسه"
                        :show-reset="currentStepId === 'confirm'"
                        reset-label="بازنشانی فرم"
                        @go-to-step="goToStep"
                        @prev="prevStep"
                        @next="nextStep"
                        @submit="submit"
                        @reset="resetForm"
                    />

                    <div class="min-w-0 min-h-[420px]">
                        <section
                        v-show="currentStepId === 'basic'"
                        class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 p-5 shadow-sm"
                    >
                    <div class="mb-4">
                        <h3 class="text-sm font-bold text-gray-900 dark:text-white">اطلاعات کلی</h3>
                        <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">عنوان، فصل، ترتیب و وضعیت انتشار</p>
                    </div>
                    <div class="space-y-4">

                            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div class="md:col-span-2">
                                    <label for="section"
                                        class="block mb-1 text-xs font-semibold text-gray-900 dark:text-gray-100">انتخاب
                                        فصل</label>
                                    <Listbox id="section" v-model="selectedSection" v-slot="{ open }" as="div"
                                        class="w-full">
                                        <div v-if="open" class="fixed inset-0 z-10 bg-black opacity-10 dark:opacity-60">
                                        </div>
                                        <div class="relative" :class="open ? ' z-20' : ''">
                                            <ListboxButton
                                                :class="{ 'outline-none ring-2 ring-offset-1 ring-offset-white dark:ring-offset-gray-900 ring-yellow-500': open, 'text-rose-500 dark:text-rose-500 ring-2 ring-rose-500 ring-offset-1 ring-offset-white dark:ring-offset-gray-900': errors && errors.section_id }"
                                                class="flex justify-between items-center bg-gray-100 text-gray-900 text-sm font-medium rounded-lg outline-none w-full p-2 dark:bg-gray-700 dark:placeholder-gray-400 dark:text-white">
                                                <div class="flex items-center">
                                                    <span class="mx-2 flex items-center line-clamp-1">{{ selectedSection
                                                        ?
                                                        selectedSection.title
                                                        : '' }}</span>
                                                </div>
                                                <div class="ms-4 py-1.5">
                                                    <svg class="w-2 h-3"
                                                        :class="open ? 'rotate-180 transition duration-500' : ''"
                                                        viewBox="0 0 8 5" fill="none"
                                                        xmlns="http://www.w3.org/2000/svg">
                                                        <path d="M7.06597 0.94873L3.95486 4.05984L0.84375 0.94873"
                                                            stroke="currentColor" stroke-width="1.23077"
                                                            stroke-linecap="round" stroke-linejoin="round">
                                                        </path>
                                                    </svg>
                                                </div>
                                            </ListboxButton>
                                            <ListboxOptions
                                                class="absolute z-10 mt-1.5 w-full text-gray-900 dark:text-white bg-white dark:bg-gray-700 text-xs space-y-1 p-1 rounded-xl">
                                                <ListboxOption v-for="(section, index) in course.sections" :key="index"
                                                    :value="section"
                                                    :disabled="selectedSection && selectedSection.id === section.id"
                                                    @click.prevent="prepareOrderOptions"
                                                    class="flex items-center px-2 py-3 md:py-2 rounded-lg cursor-pointer hover:bg-gray-200/60 dark:hover:bg-gray-800/60">
                                                    <span class="ms-2 font-semibold">{{ index + 1 + ' - ' +
                                                        section.title
                                                    }}</span>
                                                </ListboxOption>
                                            </ListboxOptions>
                                        </div>
                                    </Listbox>
                                    <span v-if="errors && errors.section_id"
                                        class="mt-1 text-rose-500 text-xs font-medium">
                                        {{ errors.section_id[0] }}
                                    </span>
                                </div>
                                <div class="md:col-span-1">
                                    <label for="order"
                                        class="block mb-1 text-xs font-semibold text-gray-900 dark:text-gray-100">شماره
                                        جلسه</label>
                                    <Listbox id="order" v-model="selectedOrder" v-slot="{ open }" as="div"
                                        class="w-full">
                                        <div v-if="open" class="fixed inset-0 z-10 bg-black opacity-10 dark:opacity-60">
                                        </div>
                                        <div class="relative" :class="open ? ' z-20' : ''">
                                            <ListboxButton
                                                :class="{ 'outline-none ring-2 ring-offset-1 ring-offset-white dark:ring-offset-gray-900 ring-yellow-500': open, 'text-rose-500 dark:text-rose-500 ring-2 ring-rose-500 ring-offset-1 ring-offset-white dark:ring-offset-gray-900': errors && errors.order }"
                                                class="flex justify-between items-center bg-gray-100 text-gray-900 text-sm font-medium rounded-lg outline-none w-full p-2 dark:bg-gray-700 dark:placeholder-gray-400 dark:text-white">
                                                <div class="flex items-center">
                                                    <span class="mx-2 flex items-center line-clamp-1">{{ selectedOrder
                                                    }}</span>
                                                </div>
                                                <div class="ms-4 py-1.5">
                                                    <svg class="w-2 h-3"
                                                        :class="open ? 'rotate-180 transition duration-500' : ''"
                                                        viewBox="0 0 8 5" fill="none"
                                                        xmlns="http://www.w3.org/2000/svg">
                                                        <path d="M7.06597 0.94873L3.95486 4.05984L0.84375 0.94873"
                                                            stroke="currentColor" stroke-width="1.23077"
                                                            stroke-linecap="round" stroke-linejoin="round">
                                                        </path>
                                                    </svg>
                                                </div>
                                            </ListboxButton>
                                            <ListboxOptions
                                                class="absolute z-10 mt-1.5 w-full text-gray-900 dark:text-white bg-white dark:bg-gray-700 text-xs space-y-1 p-1 rounded-xl">
                                                <ListboxOption v-for="(order, index) in orderOptions" :key="index"
                                                    :value="order" :disabled="selectedOrder && selectedOrder === order"
                                                    class="flex items-center px-2 py-3 md:py-2 rounded-lg cursor-pointer hover:bg-gray-200/60 dark:hover:bg-gray-800/60">
                                                    <span class="ms-2 font-semibold">{{ order }}</span>
                                                </ListboxOption>
                                            </ListboxOptions>
                                        </div>
                                    </Listbox>
                                    <span v-if="errors && errors.order" class="mt-1 text-rose-500 text-xs font-medium">
                                        {{ errors.order[0] }}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label for="title"
                                    class="block mb-1 text-xs font-semibold text-gray-900 dark:text-gray-100">عنوان
                                    فارسی
                                    جلسه</label>
                                <input type="text" id="title" v-model="title"
                                    class="bg-gray-100 text-gray-900 text-sm rounded-lg outline-none focus:ring-2 focus:ring-offset-1 ring-offset-white dark:ring-offset-gray-900 focus:ring-yellow-500 block w-full p-2.5 dark:bg-gray-700 dark:placeholder-gray-400 dark:text-white"
                                    :class="{ 'text-rose-500 dark:text-rose-500 ring-2 ring-rose-500 ring-offset-1 ring-offset-white dark:ring-offset-gray-900': errors && errors.title }"
                                    placeholder="" required />
                                <span v-if="errors && errors.title" class="mt-1 text-rose-500 text-xs font-medium">
                                    {{ errors.title[0] }}
                                </span>
                            </div>

                            <div>
                                <label for="english_title"
                                    class="block mb-1 text-xs font-semibold text-gray-900 dark:text-gray-100">عنوان
                                    انگلیسی جلسه</label>
                                <input type="text" id="english_title" v-model="english_title"
                                    @input="filterInputEnglishTitle"
                                    class="bg-gray-100 text-gray-900 text-sm rounded-lg outline-none focus:ring-2 focus:ring-offset-1 ring-offset-white dark:ring-offset-gray-900 focus:ring-yellow-500 block w-full p-2.5 dark:bg-gray-700 dark:placeholder-gray-400 dark:text-white"
                                    :class="{ 'text-rose-500 dark:text-rose-500 ring-2 ring-rose-500 ring-offset-1 ring-offset-white dark:ring-offset-gray-900': errors && errors.english_title }"
                                    placeholder="" required />
                                <span v-if="errors && errors.english_title"
                                    class="mt-1 text-rose-500 text-xs font-medium">
                                    {{ errors.english_title[0] }}
                                </span>
                                <p class="text-xs text-gray-400 mt-1">این فیلد برای ساخت آدرس (slug) جلسه استفاده
                                    می‌شود.</p>
                            </div>

                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label for="publish"
                                    class="field-label">وضعیت انتشار</label>
                                <ul :class="{ 'text-rose-500 dark:text-rose-500 ring-2 ring-rose-500 ring-offset-1 ring-offset-white dark:ring-offset-gray-900': errors && errors.publish }"
                                    class="h-10 grid w-full gap-3 grid-cols-2 p-1 rounded-lg bg-gray-100 dark:bg-gray-700">
                                    <li>
                                        <input v-model="publish" type="radio" id="publish-0" name="publish" :value="0"
                                            class="hidden peer" required />
                                        <label for="publish-0"
                                            class="h-full inline-flex items-center justify-between w-full p-1.5 text-gray-700 dark:text-gray-200 rounded-lg cursor-pointer peer-checked:text-black peer-checked:bg-yellow-400">
                                            <div class="block text-xs font-semibold text-center w-full">
                                                پیش‌نویس
                                            </div>
                                        </label>
                                    </li>
                                    <li>
                                        <input v-model="publish" type="radio" id="publish-1" name="publish" :value="1"
                                            class="hidden peer" :disabled="!canDirectPublish">
                                        <label for="publish-1"
                                            class="h-full inline-flex items-center justify-between w-full p-1.5 text-gray-700 dark:text-gray-200 rounded-lg cursor-pointer peer-checked:text-black peer-checked:bg-yellow-400"
                                            :class="{ 'opacity-50 cursor-not-allowed': !canDirectPublish }">
                                            <div class="block text-xs font-semibold text-center w-full">
                                                {{ canDirectPublish ? 'منتشر شود' : 'ارسال برای تایید' }}
                                            </div>
                                        </label>
                                    </li>
                                </ul>
                                <span v-if="errors && errors.publish" class="mt-1 text-rose-500 text-xs font-medium">
                                    {{ errors.publish[0] }}
                                </span>
                                <p class="text-xs text-gray-400 mt-1">
                                    {{ canDirectPublish
                                        ? 'اگر منتشر شود، جلسه برای دانشجویان قابل مشاهده خواهد بود.'
                                        : 'برای انتشار از صفحه جلسه درخواست بفرستید. لغو انتشار فقط توسط بررسی‌کننده انجام می‌شود.' }}
                                </p>

                            </div>

                            <div>
                                <label for="publish_date"
                                    class="block mb-1 text-xs font-semibold text-gray-900 dark:text-gray-100">تاریخ
                                    انتشار</label>
                                <input type="datetime-local" id="publish_date" v-model="publish_date"
                                    class="text-center bg-gray-100 text-gray-900 text-sm rounded-lg outline-none focus:ring-2 focus:ring-offset-1 ring-offset-white dark:ring-offset-gray-900 focus:ring-yellow-500 block w-full p-2.5 dark:bg-gray-700 dark:text-white"
                                    :class="{ 'text-rose-500 dark:text-rose-500 ring-2 ring-rose-500 ring-offset-1 ring-offset-white dark:ring-offset-gray-900': errors && errors.publish_date }" />
                                <span v-if="errors && errors.publish_date"
                                    class="mt-1 text-rose-500 text-xs font-medium">
                                    {{ errors.publish_date[0] }}
                                </span>
                                <p class="text-xs text-gray-400">درصورتی که قرار است جلسه بعدا منتشر شود تاریخ را مشخص
                                    کنید.
                                </p>
                            </div>

                            <div>
                                <label for="lock"
                                    class="block mb-1 text-xs font-semibold text-gray-900 dark:text-gray-100">وضعیت
                                    دسترسی</label>
                                <ul :class="{ 'text-rose-500 dark:text-rose-500 ring-2 ring-rose-500 ring-offset-1 ring-offset-white dark:ring-offset-gray-900': errors && errors.lock }"
                                    class="h-10 grid w-full gap-3 grid-cols-2 p-1 rounded-lg bg-gray-100 dark:bg-gray-700">
                                    <li>
                                        <input v-model="lock" type="radio" id="lock-0" name="lock" value="0" checked
                                            class="hidden peer" required />
                                        <label for="lock-0"
                                            class="h-full inline-flex items-center justify-between w-full p-1.5 text-gray-700 dark:text-gray-200 rounded-lg cursor-pointer peer-checked:text-black peer-checked:bg-green-400">
                                            <div class="block text-xs font-semibold text-center w-full">
                                                عمومی باشد
                                            </div>
                                        </label>
                                    </li>
                                    <li>
                                        <input v-model="lock" type="radio" id="lock-1" name="lock" value="1"
                                            class="hidden peer">
                                        <label for="lock-1"
                                            class="h-full inline-flex items-center justify-between w-full p-1.5 text-gray-700 dark:text-gray-200 rounded-lg cursor-pointer peer-checked:text-black peer-checked:bg-rose-500">
                                            <div class="block text-xs font-semibold text-center w-full">
                                                قفل شود
                                            </div>
                                        </label>
                                    </li>
                                </ul>
                                <span v-if="errors && errors.lock" class="mt-1 text-rose-500 text-xs font-medium">
                                    {{ errors.lock[0] }}
                                </span>
                                <p class="text-xs text-gray-400 mt-1">اگر جلسه قفل باشد فقط افرادی که دوره را دارند
                                    میتوانند
                                    جلسه را مشاهده
                                    کنند.</p>
                            </div>
                            </div>
                    </div>
                    </section>
                    <section
                        v-show="currentStepId === 'details'"
                        class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 p-5 shadow-sm"
                    >
                    <div class="mb-4">
                        <h3 class="text-sm font-bold text-gray-900 dark:text-white">جزئیات آموزشی</h3>
                        <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">توضیحات و کلمات کلیدی برای SEO</p>
                    </div>
                        <div class="space-y-4">

                            <div>
                                <label for="description"
                                    class="-mb-12 flex items-center text-xs font-semibold text-gray-900 dark:text-gray-100">توضیحات
                                    جلسه
                                </label>
                                <EditorComponent ref="description" :submitButton="false" :cancelButton="false"
                                    :helpButton="false" :focusedBorder="'2px #eab308 solid'"
                                    :bodyClass="['bg-gray-100', 'text-gray-900', 'dark:bg-gray-700', 'dark:text-white']"
                                    :toolbarClass="['bg-slate-50', 'dark:bg-slate-800', 'px-2', 'rounded-lg', 'my-2', 'flex', 'flex-wrap']"
                                    :errors="errors && errors.description ? errors.description[0] : ''"
                                    :placeholder="'توضیحات جلسه ...'" v-model="description"> </EditorComponent>
                            </div>

                            <div>
                                <label for="meta_keywords"
                                    class="block mb-1 text-xs font-medium text-gray-900 dark:text-gray-300">کلمات
                                    کلیدی
                                    <span class="text-gray-400">(حداقل 3 و حداکثر 10 کلمه)</span>
                                </label>
                                <textarea id="meta_keywords" rows="3" v-model="meta_keywords"
                                    class="bg-gray-100 text-gray-900 text-sm rounded-lg outline-none focus:ring-2 focus:ring-offset-1 ring-offset-white dark:ring-offset-gray-900 focus:ring-yellow-500 block w-full p-2.5 dark:bg-gray-700 dark:placeholder-gray-400 dark:text-white"
                                    :class="{ 'text-rose-500 dark:text-rose-500 ring-2 ring-rose-500 ring-offset-1 ring-offset-white dark:ring-offset-gray-900': errors && errors.meta_keywords }"
                                    placeholder=""></textarea>
                                <span v-if="errors && errors.meta_keywords"
                                    class="mt-1 text-rose-500 text-xs font-medium">
                                    {{ errors.meta_keywords[0] }}
                                </span>
                                <p class="text-xs text-gray-400 mt-1">
                                    کلمات کلیدی را با کاما (,) جدا کنید. این کلمات برای SEO استفاده می‌شوند.
                                    <span class="block mt-1"
                                        :class="metaKeywordsCount < 3 || metaKeywordsCount > 10 ? 'text-rose-500' : 'text-green-500'">
                                        تعداد کلمات: {{ metaKeywordsCount }} / 3-10
                                    </span>
                                </p>
                            </div>

                        </div>
                    </section>
                    <section
                        v-show="currentStepId === 'media'"
                        class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 p-5 shadow-sm"
                    >
                    <div class="mb-4">
                        <h3 class="text-sm font-bold text-gray-900 dark:text-white">فایل و رسانه</h3>
                        <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">ویدیو و فایل پیوست جلسه</p>
                    </div>
                    <div class="grid grid-cols-1 gap-4">
                        <div class="h-max">
                            <div class="w-full">
                                <input
                                    id="video"
                                    ref="video"
                                    type="file"
                                    class="hidden"
                                    :accept="fileValidationRules.video.extensions.join(',')"
                                    @change="handleVideo"
                                />
                                <label
                                    class="block mb-1.5 text-xs font-semibold text-gray-900 dark:text-gray-100">
                                    ویدیوی جلسه
                                </label>

                                <div class="flex items-center justify-center w-full">
                                    <!-- 1. Existing Saved Video on Server (Old Video) or Newly Selected Local Video -->
                                    <div v-if="oldVideo || video" class="w-full max-w-3xl mx-auto space-y-3">
                                        <!-- Saved Video on Server -->
                                        <AdminVideoPlayer
                                            v-if="oldVideo && video == null"
                                            :src="oldVideo"
                                            :poster="videoPreview.thumbnail || ''"
                                            :title="episode?.title || 'ویدیوی ذخیره‌شده روی سرور'"
                                            badge-text="ویدیوی ذخیره‌شده"
                                            @change="openVideoPicker"
                                            @remove="() => removeFile('video')"
                                        />

                                        <!-- Newly Selected Local Video (Playable File Object) -->
                                        <AdminVideoPlayer
                                            v-else-if="video"
                                            :src="video"
                                            :poster="videoPreview.thumbnail"
                                            :title="videoPreview.name"
                                            :size="videoPreview.size"
                                            badge-text="ویدیوی انتخابی جدید"
                                            @change="openVideoPicker"
                                            @remove="removeVideo"
                                        />

                                        <!-- Media Actions & Status Toolbar -->
                                        <div class="flex items-center justify-between flex-wrap gap-2.5 p-3 rounded-2xl bg-gray-50/90 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                                            <div class="flex items-center gap-2 text-xs">
                                                <span class="text-xs font-medium text-gray-500 dark:text-gray-400">وضعیت ویدیو:</span>
                                                <MediaStatusBadge
                                                    :status="uploadStatus.video"
                                                    :percent="progress.video.percent"
                                                    :extra="uploadStatus.video === 'processing' && processingProgress != null ? (Math.round(processingProgress) + '٪') : ''"
                                                />
                                            </div>
                                            <div class="flex items-center gap-2 flex-wrap">
                                                <button
                                                    v-if="video && uploadStatus.video === 'uploading'"
                                                    type="button"
                                                    @click.prevent="cancelUpload('video')"
                                                    title="لغو آپلود"
                                                    class="h-8 px-3 rounded-lg bg-rose-500 text-white text-xs font-semibold shadow hover:bg-rose-600 transition">
                                                    لغو آپلود
                                                </button>
                                                <button
                                                    v-if="video_id && ['queued', 'processing'].includes(uploadStatus.video)"
                                                    type="button"
                                                    @click.prevent="cancelProcessing(video_id)"
                                                    :disabled="cancellingProcess"
                                                    title="لغو پردازش"
                                                    class="h-8 px-3 rounded-lg bg-rose-500 text-white text-xs font-semibold shadow hover:bg-rose-600 transition disabled:opacity-60">
                                                    {{ cancellingProcess ? '...' : 'لغو پردازش' }}
                                                </button>
                                                <button
                                                    v-if="uploadStatus.video === 'local-processing'"
                                                    type="button"
                                                    @click.prevent="cancelLocalProcessing"
                                                    :disabled="cancellingProcess"
                                                    title="لغو پردازش محلی"
                                                    class="h-8 px-3 rounded-lg bg-rose-500 text-white text-xs font-semibold shadow hover:bg-rose-600 transition disabled:opacity-60">
                                                    {{ cancellingProcess ? '...' : 'لغو پردازش محلی' }}
                                                </button>
                                                <button
                                                    v-if="video && (uploadStatus.video === 'pending' || uploadStatus.video === 'error') && processingMode === 'server'"
                                                    type="button"
                                                    @click.prevent="uploadFile(episode.id, 'video')"
                                                    title="آپلود به سرور"
                                                    class="h-8 px-3 rounded-lg bg-yellow-400 hover:bg-yellow-500 text-gray-900 text-xs font-bold shadow transition">
                                                    آپلود به سرور
                                                </button>
                                                <button
                                                    v-if="video_id && ['processing-error', 'uploaded', 'queued', 'failed', 'processed'].includes(uploadStatus.video) && processingMode === 'server'"
                                                    type="button"
                                                    @click.prevent="startProcessing(video_id)"
                                                    :title="uploadStatus.video === 'processed' ? 'پردازش مجدد' : 'شروع پردازش'"
                                                    class="h-8 px-3 rounded-lg bg-yellow-400 text-gray-900 text-xs font-bold shadow hover:bg-yellow-300 transition">
                                                    {{ uploadStatus.video === 'processed' ? 'پردازش مجدد' : 'شروع پردازش' }}
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    <!-- 3. No Video - Upload Dropzone with 16:9 Aspect Ratio -->
                                    <div
                                        v-else
                                        class="relative border-2 border-dashed flex flex-col items-center justify-center w-full max-w-3xl mx-auto rounded-2xl cursor-pointer transition overflow-hidden aspect-video group/drop"
                                        :class="[
                                            errors && errors.video ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300 dark:border-gray-700 hover:border-yellow-500 dark:hover:border-yellow-400 bg-gray-50/70 dark:bg-gray-800/40 hover:bg-gray-100/70 dark:hover:bg-gray-800/70',
                                        ]"
                                        @dragover.prevent
                                        @drop.prevent="handleVideo"
                                        @click="openVideoPicker"
                                    >
                                        <div class="flex flex-col items-center justify-center p-6 text-center pointer-events-none">
                                            <div class="w-16 h-16 rounded-2xl bg-yellow-400/20 border border-yellow-400/30 flex items-center justify-center mb-4 text-yellow-500 group-hover/drop:scale-110 transition-transform">
                                                <svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                                                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                </svg>
                                            </div>
                                            <p class="mb-1 text-sm font-bold text-gray-800 dark:text-gray-100">
                                                کلیک برای انتخاب یا کشیدن و رها کردن ویدیوی جلسه
                                            </p>
                                            <p class="text-xs text-gray-500 dark:text-gray-400 mt-1 font-sans">
                                                {{ fileValidationRules.video.extensions.join(' · ') }} (حداکثر {{ formatFileSize(fileValidationRules.video.maxSize, 0, 'fa') }})
                                            </p>
                                            <button
                                                type="button"
                                                class="mt-4 rounded-xl px-5 py-2 text-xs font-bold text-gray-900 bg-yellow-400 hover:bg-yellow-500 transition shadow-sm pointer-events-auto"
                                                @click.stop="openVideoPicker"
                                            >
                                                انتخاب فایل ویدیو
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <span v-if="errors && errors.video" class="mt-1 text-rose-500 text-xs font-medium block">
                                    {{ errors.video[0] }}
                                </span>

                                <!-- Processing Mode Selected Badge & Switcher Trigger -->
                                <div v-if="video || oldVideo" class="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 px-3 py-2 text-xs">
                                    <div class="flex items-center gap-2">
                                        <span class="text-gray-500 dark:text-gray-400">شیوه پردازش:</span>
                                        <span class="inline-flex items-center gap-1.5 font-bold text-gray-800 dark:text-gray-200">
                                            <span class="w-2 h-2 rounded-full" :class="processingMode === 'local' ? 'bg-sky-500' : 'bg-amber-500'"></span>
                                            {{ processingMode === 'local' ? 'پردازش روی این کامپیوتر (Local Video Processor)' : 'پردازش روی سرور ورکر' }}
                                        </span>
                                        <span class="text-[11px] text-gray-400">({{ processOptions?.storage_disk || storageDisk }})</span>
                                    </div>
                                    <button
                                        v-if="canManageAllVideoOptions"
                                        type="button"
                                        @click.prevent="showProcessingModeSheet = true"
                                        class="text-xs font-bold text-yellow-600 dark:text-yellow-400 hover:underline">
                                        تغییر شیوه یا دیسک
                                    </button>
                                    <span v-else class="text-[11px] font-semibold text-gray-400">قفل‌شده روی پردازش محلی و DL</span>
                                </div>

                                <div v-if="video_id || video || oldVideo" class="mt-4 space-y-3">
                                    <!-- Local Processor Info Card -->
                                    <div v-if="processingMode === 'local'" class="rounded-2xl border border-sky-200 bg-sky-50/70 dark:border-sky-800/50 dark:bg-sky-950/20 p-3.5 space-y-3">
                                        <div class="flex items-start justify-between gap-3 text-xs">
                                            <div class="flex items-center gap-2.5">
                                                <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/20 text-sky-600 dark:text-sky-400 font-bold shrink-0">
                                                    💻
                                                </div>
                                                <div>
                                                    <span class="font-bold text-gray-900 dark:text-white">پردازش محلی با Local Video Processor</span>
                                                    <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                                                        آپلود ویدیوی خام به هاست استاتیک و تبدیل کیفیت‌ها مستقیماً روی همین سیستم و بدون دانلود مجدد انجام می‌شود.
                                                    </p>
                                                </div>
                                            </div>
                                            <a
                                                :href="localProcessDownloadUrl"
                                                target="_blank"
                                                rel="noopener"
                                                class="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline shrink-0">
                                                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                </svg>
                                                دانلود نرم‌افزار
                                            </a>
                                        </div>

                                        <!-- Live progress if local processing active -->
                                        <div v-if="uploadStatus.video === 'local-processing'" class="rounded-xl bg-white dark:bg-gray-900 p-3 border border-sky-200 dark:border-sky-800 space-y-2">
                                            <div class="flex items-center justify-between text-xs font-semibold">
                                                <span class="text-sky-700 dark:text-sky-300 flex items-center gap-2">
                                                    <svg class="w-3.5 h-3.5 animate-spin text-sky-500" viewBox="0 0 24 24" fill="none">
                                                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                                                    </svg>
                                                    {{ localPhaseText }}
                                                </span>
                                                <span class="text-sky-600 dark:text-sky-400 font-bold">{{ Math.round(processingProgress || 0) }}%</span>
                                            </div>
                                            <div class="w-full bg-gray-200 dark:bg-gray-700 h-2 rounded-full overflow-hidden">
                                                <div class="bg-sky-500 h-2 rounded-full transition-all duration-300" :style="{ width: `${processingProgress || 0}%` }"></div>
                                            </div>
                                            <div class="flex items-center justify-between pt-1">
                                                <button
                                                    type="button"
                                                    @click="reopenLocalApp"
                                                    class="text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline">
                                                    برنامه باز نشد؟ کلیک برای اجرای مجدد
                                                </button>
                                                <button
                                                    type="button"
                                                    @click="cancelLocalProcessing"
                                                    :disabled="cancellingProcess"
                                                    class="text-[11px] font-semibold text-rose-500 hover:underline">
                                                    {{ cancellingProcess ? 'در حال لغو...' : 'لغو پردازش' }}
                                                </button>
                                            </div>
                                        </div>

                                        <!-- Button to start directly if desired -->
                                        <div v-else-if="video_id || (video && uploadStatus.video === 'processed')" class="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                class="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold bg-sky-500 text-white shadow-sm hover:bg-sky-600 transition disabled:opacity-60"
                                                :disabled="localProcessingLoading || !canStartProcessing"
                                                @click.prevent="startLocalProcessing">
                                                <svg v-if="localProcessingLoading" class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                                                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                                                </svg>
                                                {{ uploadStatus.video === 'processed' ? 'پردازش مجدد با نرم‌افزار محلی' : 'شروع پردازش با نرم‌افزار محلی' }}
                                            </button>
                                        </div>
                                    </div>

                                    <VideoProcessOptions
                                        v-model="processOptions"
                                        v-model:watermark-file="watermarkFile"
                                        :source-height="sourceHeight"
                                        :source-width="sourceWidth"
                                        :preview-file="video"
                                        :can-manage-advanced="canManageAllVideoOptions"
                                    />

                                    <!-- Server mode controls -->
                                    <div v-if="processingMode === 'server'" class="flex flex-wrap items-center gap-2">
                                        <button
                                            v-if="video_id && ['queued', 'processing'].includes(uploadStatus.video)"
                                            type="button"
                                            class="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold bg-rose-500 text-white shadow-sm hover:bg-rose-600 transition disabled:opacity-60"
                                            :disabled="cancellingProcess"
                                            @click.prevent="cancelProcessing(video_id)">
                                            {{ cancellingProcess ? 'در حال لغو...' : 'لغو پردازش' }}
                                        </button>
                                        <button
                                            v-if="video_id && ['processing-error', 'uploaded', 'failed', 'processed'].includes(uploadStatus.video)"
                                            type="button"
                                            class="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold bg-yellow-400 text-gray-900 shadow-sm hover:bg-yellow-300 transition disabled:opacity-60"
                                            :disabled="!canStartProcessing"
                                            @click.prevent="startProcessing(video_id)">
                                            {{ uploadStatus.video === 'processed' ? 'پردازش مجدد با تنظیمات انتخابی' : 'شروع پردازش با کیفیت‌های انتخابی' }}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="mt-8 pt-6 border-t border-gray-200/80 dark:border-gray-700/80">
                        <AdminAttachmentsField
                            ref="attachmentsField"
                            title="فایل پیوست (PDF، ZIP و...)"
                            hint="منابع PDF، ZIP و سایر فایل‌های کمکی جلسه"
                            :accept="fileValidationRules.attached_file.extensions.join(',')"
                            :allowed-extensions="fileValidationRules.attached_file.extensions"
                            :allowed-types="fileValidationRules.attached_file.types"
                            :max-size="fileValidationRules.attached_file.maxSize"
                            :existing-files="existingAttachs"
                            :uploading="attachmentUploading"
                            :saving-title-id="savingAttachTitleId"
                            :removing-id="removingAttachId"
                            @change="onPendingAttachChange"
                            @remove-existing="removeExistingAttach"
                            @update-existing-title="updateExistingAttachTitle"
                        />
                    </div>
                    </section>
                    <section
                        v-show="currentStepId === 'confirm'"
                        class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 p-5 sm:p-6 shadow-sm space-y-6"
                    >
                        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-gray-100 dark:border-gray-800">
                            <div>
                                <div class="flex items-center gap-2">
                                    <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                                    <h3 class="text-base font-bold text-gray-900 dark:text-white">بررسی نهایی و ذخیره تغییرات</h3>
                                </div>
                                <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    اطلاعات جلسه و ویدیو را بازبینی کنید؛ می‌توانید ویدیو را مستقیماً در پلیر زیر پخش و ارزیابی نمایید
                                </p>
                            </div>
                            <span class="self-start sm:self-auto text-xs font-semibold px-3 py-1 rounded-full bg-yellow-400/20 text-yellow-700 dark:text-yellow-400 border border-yellow-400/30">
                                مرحله ۴ از ۴: بررسی نهایی
                            </span>
                        </div>

                        <!-- Playable Video in Confirm Step (Either newly selected file or existing server video) -->
                        <div v-if="video || oldVideo" class="space-y-2">
                            <div class="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 px-1 font-semibold">
                                <span class="flex items-center gap-1.5">
                                    <svg class="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    پیش‌نمایش زنده ویدیو
                                </span>
                                <span class="text-slate-400 font-normal text-[11px]">با دکمه پخش، از صحت ویدیو اطمینان حاصل کنید</span>
                            </div>
                            <AdminVideoPlayer
                                :src="video || oldVideo"
                                :poster="videoPreview.thumbnail || ''"
                                :title="video ? videoPreview.name : (title || episode?.title)"
                                :size="video ? videoPreview.size : 0"
                                :allow-change="false"
                                :allow-remove="false"
                                :badge-text="video ? 'ویدیوی جدید انتخابی' : 'ویدیوی ذخیره‌شده'"
                            />
                        </div>

                        <!-- Graphical Review Cards Grid -->
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <!-- Card 1: Episode Details & Access -->
                            <div class="rounded-2xl bg-gray-50/80 dark:bg-gray-800/50 border border-gray-200/80 dark:border-gray-700/80 p-4 space-y-3">
                                <div class="flex items-center gap-2 pb-2.5 border-b border-gray-200/60 dark:border-gray-700/60">
                                    <div class="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                        </svg>
                                    </div>
                                    <h4 class="text-xs font-bold text-gray-900 dark:text-white">مشخصات جلسه و دسترسی</h4>
                                </div>

                                <div class="space-y-2 text-xs">
                                    <div class="flex items-center justify-between py-1 border-b border-gray-100 dark:border-gray-700/40">
                                        <span class="text-gray-500 dark:text-gray-400">عنوان فارسی:</span>
                                        <span class="font-bold text-gray-900 dark:text-gray-100 text-end">{{ title || '—' }}</span>
                                    </div>
                                    <div class="flex items-center justify-between py-1 border-b border-gray-100 dark:border-gray-700/40">
                                        <span class="text-gray-500 dark:text-gray-400">عنوان انگلیسی:</span>
                                        <span class="font-medium text-gray-800 dark:text-gray-200 text-end" dir="ltr">{{ english_title || '—' }}</span>
                                    </div>
                                    <div class="flex items-center justify-between py-1 border-b border-gray-100 dark:border-gray-700/40">
                                        <span class="text-gray-500 dark:text-gray-400">فصل انتخابی:</span>
                                        <span class="font-semibold text-gray-800 dark:text-gray-200 text-end">{{ selectedSection?.title || '—' }}</span>
                                    </div>
                                    <div class="flex items-center justify-between py-1 border-b border-gray-100 dark:border-gray-700/40">
                                        <span class="text-gray-500 dark:text-gray-400">شماره ترتیب جلسه:</span>
                                        <span class="px-2 py-0.5 rounded-md bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold">جلسه {{ selectedOrder }}</span>
                                    </div>
                                    <div class="flex items-center justify-between py-1">
                                        <span class="text-gray-500 dark:text-gray-400">وضعیت و دسترسی:</span>
                                        <div class="flex items-center gap-1.5">
                                            <span class="px-2 py-0.5 rounded-md text-[11px] font-bold" :class="String(publish) === '1' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'">
                                                {{ String(publish) === "1" ? "منتشر شده" : "پیش‌نویس" }}
                                            </span>
                                            <span class="px-2 py-0.5 rounded-md text-[11px] font-bold" :class="String(lock) === '1' ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'">
                                                {{ String(lock) === "1" ? "قفل (ویژه اعضا)" : "رایگان / عمومی" }}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Card 2: Video Status & Processing Strategy -->
                            <div class="rounded-2xl bg-gray-50/80 dark:bg-gray-800/50 border border-gray-200/80 dark:border-gray-700/80 p-4 space-y-3">
                                <div class="flex items-center justify-between pb-2.5 border-b border-gray-200/60 dark:border-gray-700/60">
                                    <div class="flex items-center gap-2">
                                        <div class="w-7 h-7 rounded-lg bg-yellow-400/20 text-yellow-600 dark:text-yellow-400 flex items-center justify-center shrink-0">
                                            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                                <path stroke-linecap="round" stroke-linejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        <h4 class="text-xs font-bold text-gray-900 dark:text-white">وضعیت رسانه و پردازش</h4>
                                    </div>
                                    <button
                                        v-if="video || oldVideo"
                                        type="button"
                                        class="text-[11px] font-bold text-yellow-600 dark:text-yellow-400 hover:underline"
                                        @click="showProcessingModeSheet = true"
                                    >
                                        تغییر شیوه
                                    </button>
                                </div>

                                <div class="space-y-2 text-xs">
                                    <div class="flex items-center justify-between py-1 border-b border-gray-100 dark:border-gray-700/40">
                                        <span class="text-gray-500 dark:text-gray-400">وضعیت فعلی ویدیو:</span>
                                        <div class="flex items-center gap-1.5">
                                            <MediaStatusBadge
                                                v-if="oldVideo || video"
                                                :status="uploadStatus.video"
                                                :percent="progress.video.percent"
                                                :extra="uploadStatus.video === 'processing' && processingProgress != null ? (Math.round(processingProgress) + '٪') : ''"
                                            />
                                            <span class="font-medium text-gray-800 dark:text-gray-200">{{ videoStatusLabel }}</span>
                                        </div>
                                    </div>
                                    <div class="flex items-center justify-between py-1 border-b border-gray-100 dark:border-gray-700/40">
                                        <span class="text-gray-500 dark:text-gray-400">روش پردازش:</span>
                                        <span
                                            class="px-2 py-0.5 rounded-lg text-[11px] font-bold"
                                            :class="processingMode === 'local' ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400' : 'bg-yellow-400/20 text-yellow-700 dark:text-yellow-400'"
                                        >
                                            {{ processingMode === 'local' ? 'کامپیوتر شما (Local Video Processor)' : 'سرور ورکر' }}
                                        </span>
                                    </div>
                                    <div class="flex items-center justify-between py-1 border-b border-gray-100 dark:border-gray-700/40">
                                        <span class="text-gray-500 dark:text-gray-400">محل ذخیره‌سازی:</span>
                                        <span class="font-medium text-gray-800 dark:text-gray-200">
                                            {{ (processOptions?.storage_disk || storageDisk) === 'static' ? 'هاست استاتیک (static.zanburak.ir)' : (processOptions?.storage_disk || storageDisk) === 'dl' ? 'هاست دانلود (dl.zanburak.ir)' : 'دیسک ورکر' }}
                                        </span>
                                    </div>
                                    <div class="flex items-center justify-between py-1">
                                        <span class="text-gray-500 dark:text-gray-400">فایل‌های پیوست:</span>
                                        <span class="font-medium text-gray-800 dark:text-gray-200">{{ attachmentSummaryLabel }}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Pending action notices -->
                        <div v-if="video && uploadStatus.video === 'pending'" class="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200/60 dark:border-amber-700/40 p-3.5 flex items-start gap-3">
                            <div class="w-5 h-5 rounded-full bg-amber-400/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                                <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
                                </svg>
                            </div>
                            <p class="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                                ویدیوی جدیدی برای این جلسه انتخاب شده است. با ثبت نهایی، فرآیند آپلود یا انتقال به برنامه پردازشگر محلی در پس‌زمینه آغاز خواهد شد.
                            </p>
                        </div>
                    </section>
                    </div>
                </div>
            </form>
        </div>

        <!-- Upload progress bottom sheet -->
        <BottomSheetDrawer
            v-model="showUploadProgressModal"
            :initialHeight="0.65"
            :maxHeight="0.9"
            :minHeight="0.45"
            :autoCloseOnMin="true"
            :closeOnBackdrop="true"
            :lockScroll="false"
            :panelClass="'bg-white dark:bg-gray-900 border-t border-gray-500/70 dark:border-gray-700/70 rounded-t-2xl lg:rounded-b-2xl lg:w-[35rem] shadow-[0_-8px_30px_rgba(15,23,42,0.35)]'"
            :contentClass="'px-4 pb-4 overflow-auto custom-scrollbar'"
            :backdropClass="'bg-gray-300/30 dark:bg-gray-500/30 backdrop-blur-sm'"
        >
            <div class="relative p-6 text-center">
                <h3 class="mb-2 text-base font-bold text-gray-900 dark:text-white">{{ uploadProgressTitle }}</h3>
                <p class="mb-5 text-sm text-gray-500 dark:text-gray-400">{{ uploadProgressSubtitle }}</p>

                <div v-if="hasActiveFileTransfer" class="mb-5 flex flex-col items-center">
                    <div class="w-max h-max p-2 rounded-lg bg-white dark:bg-gray-900">
                        <svg class="text-gray-500 dark:text-gray-300" width="50" height="50" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <rect fill="currentColor" x="1" y="1" rx="1" width="10" height="10">
                                <animate id="episode_spinner_c7A9" begin="0;episode_spinner_23zP.end" attributeName="x" dur="0.2s" values="1;13" fill="freeze" />
                                <animate id="episode_spinner_Acnw" begin="episode_spinner_ZmWi.end" attributeName="y" dur="0.2s" values="1;13" fill="freeze" />
                                <animate id="episode_spinner_iIcm" begin="episode_spinner_zfQN.end" attributeName="x" dur="0.2s" values="13;1" fill="freeze" />
                                <animate id="episode_spinner_WX4U" begin="episode_spinner_rRAc.end" attributeName="y" dur="0.2s" values="13;1" fill="freeze" />
                            </rect>
                            <rect fill="currentColor" x="1" y="13" rx="1" width="10" height="10">
                                <animate id="episode_spinner_YLx7" begin="episode_spinner_c7A9.end" attributeName="y" dur="0.2s" values="13;1" fill="freeze" />
                                <animate id="episode_spinner_vwnJ" begin="episode_spinner_Acnw.end" attributeName="x" dur="0.2s" values="1;13" fill="freeze" />
                                <animate id="episode_spinner_KQuy" begin="episode_spinner_iIcm.end" attributeName="y" dur="0.2s" values="1;13" fill="freeze" />
                                <animate id="episode_spinner_arKy" begin="episode_spinner_WX4U.end" attributeName="x" dur="0.2s" values="13;1" fill="freeze" />
                            </rect>
                            <rect fill="currentColor" x="13" y="13" rx="1" width="10" height="10">
                                <animate id="episode_spinner_ZmWi" begin="episode_spinner_YLx7.end" attributeName="x" dur="0.2s" values="13;1" fill="freeze" />
                                <animate id="episode_spinner_zfQN" begin="episode_spinner_vwnJ.end" attributeName="y" dur="0.2s" values="13;1" fill="freeze" />
                                <animate id="episode_spinner_rRAc" begin="episode_spinner_KQuy.end" attributeName="x" dur="0.2s" values="1;13" fill="freeze" />
                                <animate id="episode_spinner_23zP" begin="episode_spinner_arKy.end" attributeName="y" dur="0.2s" values="1;13" fill="freeze" />
                            </rect>
                        </svg>
                    </div>
                    <p v-if="uploadStatus.video === 'uploading' || attachmentUploading" class="mt-4 text-sm font-semibold text-gray-500 dark:text-gray-400">
                        در حال آپلود
                        <span v-if="uploadStatus.video === 'uploading' && attachmentUploading">ویدیو و فایل پیوست</span>
                        <span v-else-if="uploadStatus.video === 'uploading'">ویدیو</span>
                        <span v-else>فایل پیوست</span>
                        ...
                    </p>
                    <p v-else-if="uploadStatus.video === 'local-processing'" class="mt-4 text-sm font-semibold text-gray-500 dark:text-gray-400">
                        {{ localPhaseText }} ({{ Math.round(processingProgress || 0) }}%)
                    </p>
                    <p v-else-if="['queued', 'processing', 'uploaded'].includes(uploadStatus.video)" class="mt-4 text-sm font-semibold text-gray-500 dark:text-gray-400">
                        ویدیو آپلود شده و در حال پردازش است...
                    </p>
                </div>

                <div class="mb-6 space-y-1 text-start">
                    <div v-if="video" class="flex items-center justify-between p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">ویدیو</span>
                        <span class="text-xs text-gray-500">{{ videoStatusLabel }}</span>
                    </div>
                    <div v-if="attachmentUploading || pendingAttachCount" class="flex items-center justify-between p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">فایل پیوست</span>
                        <MediaStatusBadge :status="attachmentUploading ? 'uploading' : 'pending'" />
                    </div>
                </div>

                <p class="text-xs text-gray-400">می‌توانید این پنجره را ببندید؛ آپلود و پردازش در پس‌زمینه ادامه دارد.</p>
            </div>
        </BottomSheetDrawer>

        <!-- Submit warning when files pending -->
        <BottomSheetDrawer
            v-model="showSubmitWarningModal"
            :initialHeight="0.5"
            :maxHeight="0.7"
            :minHeight="0.4"
            :autoCloseOnMin="true"
            :closeOnBackdrop="true"
            :lockScroll="true"
            :panelClass="'bg-white dark:bg-gray-900 border-t border-gray-500/70 dark:border-gray-700/70 rounded-t-2xl lg:rounded-b-2xl shadow-[0_-8px_30px_rgba(15,23,42,0.35)]'"
            :contentClass="'px-4 pb-4 overflow-auto custom-scrollbar'"
            :backdropClass="'bg-gray-300/30 dark:bg-gray-500/30 backdrop-blur-sm'"
        >
            <div class="relative p-5 text-center">
                <div class="rounded-2xl bg-amber-400/20 p-2 mb-3 mx-auto w-max">
                    <svg class="w-10 h-10 text-amber-500" fill="currentColor" viewBox="0 0 256 256">
                        <path d="M227.3125,80.2345,175.76562,28.68762a16.11511,16.11511,0,0,0-11.3125-4.6875H91.54687a16.11515,16.11515,0,0,0-11.3125,4.6875L28.6875,80.2345A16.11511,16.11511,0,0,0,24,91.547v72.90625a16.11515,16.11515,0,0,0,4.6875,11.3125l51.54687,51.54687a16.11515,16.11515,0,0,0,11.3125,4.6875h72.90625a16.11511,16.11511,0,0,0,11.3125-4.6875l51.54688-51.54687A16.11515,16.11515,0,0,0,232,164.45325V91.547A16.11511,16.11511,0,0,0,227.3125,80.2345ZM120,80a8,8,0,1,1,16,0v56a8,8,0,1,1-16,0Zm8,104a12,12,0,1,1,12-12A12,12,0,0,1,128,184Z" />
                    </svg>
                </div>
                <p class="mb-2 font-semibold text-gray-700 dark:text-gray-200">فایل‌ها هنوز آپلود نشده‌اند</p>
                <p class="mb-5 text-sm text-gray-500 dark:text-gray-400">
                    ویدیو یا فایل پیوست انتخاب شده ولی هنوز آپلود نشده. با ذخیره، آپلود آغاز می‌شود.
                </p>
                <div class="flex justify-center gap-3">
                    <button type="button" class="h-9 px-4 text-sm font-semibold text-gray-700 bg-gray-200 dark:bg-gray-600 rounded-lg" @click="showSubmitWarningModal = false">
                        انصراف
                    </button>
                    <button type="button" class="h-9 px-4 text-sm font-semibold text-gray-900 bg-yellow-400 rounded-lg" @click="confirmSubmitWithUpload">
                        ذخیره و شروع آپلود
                    </button>
                </div>
            </div>
        </BottomSheetDrawer>

        <BottomSheetDrawer v-model="showSuccessEditModal" :initialHeight="0.55" :maxHeight="0.75" :minHeight="0.4"
            :autoCloseOnMin="true" :closeOnBackdrop="true" :lockScroll="true"
            :panelClass="'bg-white dark:bg-gray-900 border-t border-gray-500/70 dark:border-gray-700/70 rounded-t-2xl lg:rounded-b-2xl shadow-[0_-8px_30px_rgba(15,23,42,0.35)]'"
            :contentClass="'px-4 pb-4 overflow-auto custom-scrollbar'"
            :backdropClass="'bg-gray-300/30 dark:bg-gray-500/30 backdrop-blur-sm'">
                                <div
                                    class="relative p-4 text-center bg-white rounded-lg shadow dark:bg-gray-800 sm:p-5">
                                    <div class="rounded-2xl bg-emerald-400/20 p-2 mb-3.5 mx-auto w-max">
                                        <svg class="w-14 h-14 text-green-400" viewBox="0 0 24 24" fill="none"
                                            xmlns="http://www.w3.org/2000/svg">
                                            <path fill-rule="evenodd" clip-rule="evenodd"
                                                d="M9.02975 3.3437C10.9834 2.88543 13.0166 2.88543 14.9703 3.3437C17.7916 4.00549 19.9945 6.20842 20.6563 9.02975C21.1146 10.9834 21.1146 13.0166 20.6563 14.9703C19.9945 17.7916 17.7916 19.9945 14.9703 20.6563C13.0166 21.1146 10.9834 21.1146 9.02975 20.6563C6.20842 19.9945 4.0055 17.7916 3.3437 14.9703C2.88543 13.0166 2.88543 10.9834 3.3437 9.02974C4.0055 6.20841 6.20842 4.00549 9.02975 3.3437ZM15.0524 10.4773C15.2689 10.2454 15.2563 9.88195 15.0244 9.6655C14.7925 9.44906 14.4291 9.46159 14.2126 9.6935L11.2678 12.8487L9.77358 11.3545C9.54927 11.1302 9.1856 11.1302 8.9613 11.3545C8.73699 11.5788 8.73699 11.9425 8.9613 12.1668L10.8759 14.0814C10.986 14.1915 11.1362 14.2522 11.2919 14.2495C11.4477 14.2468 11.5956 14.181 11.7019 14.0671L15.0524 10.4773Z"
                                                fill="currentColor"></path>
                                        </svg>
                                    </div>
                                    <p class="mb-2 text-gray-700 dark:text-gray-200 font-semibold">
                                        جلسه با موفقیت ویرایش شده است.
                                    </p>
                                    <div v-if="video || pendingAttachCount || existingAttachs.length"
                                        class="mb-2 text-sm text-gray-600 dark:text-gray-300">
                                        <template v-if="video">
                                            <p v-if="uploadStatus.video === 'processed'" class="mb-1">
                                                ویدیو آپلود و پردازش شده است.
                                            </p>
                                            <p v-else class="mb-1">
                                                ویدیو آپلود شده و در حال پردازش است.
                                            </p>
                                        </template>
                                        <template v-if="existingAttachs.length || pendingAttachCount">
                                            <p class="mb-1">
                                                فایل‌های پیوست ذخیره شدند.
                                            </p>
                                        </template>
                                    </div>
                                    <p class="mb-4 text-gray-500 dark:text-gray-400 font-medium text-sm">میخوای توی
                                        همین
                                        صفحه بمونی یا بری به مشخصات دوره؟</p>
                                    <div class="flex justify-center items-center space-x-4 rtl:space-x-reverse">
                                        <button @click.prevent="() => { showSuccessEditModal = false }"
                                            class="h-9 py-2 px-3 text-sm font-semibold text-gray-700 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-100 focus:ring-2 focus:ring-offset-1 ring-offset-white dark:ring-offset-gray-700 focus:outline-none hover:text-gray-900 focus:z-10 dark:text-gray-300 dark:border-gray-500 dark:hover:text-white dark:hover:bg-gray-500 focus:ring-gray-200 dark:focus:ring-gray-600">
                                            ماندن همینجا </button>
                                        <router-link
                                            :to="{ name: 'admin-course-details', params: { courseSlug: course.slug }, query: { section: 'episodes' } }"
                                            class="w-32 h-9 py-2 px-3 text-sm font-semibold text-center text-gray-800 bg-yellow-400 rounded-lg hover:bg-opacity-80 focus:ring-2 ring-offset-1 ring-offset-white dark:ring-offset-gray-700 focus:outline-none focus:ring-yellow-400">
                                            رفتن به جلسات دوره
                                        </router-link>
                                    </div>
                                </div>
        </BottomSheetDrawer>

        <BottomSheetDrawer v-model="showErrorModal" :initialHeight="0.55" :maxHeight="0.75" :minHeight="0.4"
            :autoCloseOnMin="true" :closeOnBackdrop="true" :lockScroll="true"
            :panelClass="'bg-white dark:bg-gray-900 border-t border-gray-500/70 dark:border-gray-700/70 rounded-t-2xl lg:rounded-b-2xl shadow-[0_-8px_30px_rgba(15,23,42,0.35)]'"
            :contentClass="'px-4 pb-4 overflow-auto custom-scrollbar'"
            :backdropClass="'bg-gray-300/30 dark:bg-gray-500/30 backdrop-blur-sm'">
                                <!-- Modal content -->
                                <div
                                    class="relative p-4 text-center bg-white rounded-lg shadow dark:bg-gray-800 sm:p-5">
                                    <div class="rounded-2xl bg-amber-400/20 p-2 mb-3.5 mx-auto w-max">
                                        <svg class="w-11 h-11 text-amber-400" fill="currentColor" viewBox="0 0 256 256"
                                            id="Flat" xmlns="http://www.w3.org/2000/svg">
                                            <path
                                                d="M227.3125,80.2345,175.76562,28.68762a16.11511,16.11511,0,0,0-11.3125-4.6875H91.54687a16.11515,16.11515,0,0,0-11.3125,4.6875L28.6875,80.2345A16.11511,16.11511,0,0,0,24,91.547v72.90625a16.11515,16.11515,0,0,0,4.6875,11.3125l51.54687,51.54687a16.11515,16.11515,0,0,0,11.3125,4.6875h72.90625a16.11511,16.11511,0,0,0,11.3125-4.6875l51.54688-51.54687A16.11515,16.11515,0,0,0,232,164.45325V91.547A16.11511,16.11511,0,0,0,227.3125,80.2345ZM120,80.00012a8,8,0,1,1,16,0v56a8,8,0,1,1-16,0Zm8,104a12,12,0,1,1,12-12A12.0006,12.0006,0,0,1,128,184.00012Z">
                                            </path>
                                        </svg>
                                    </div>
                                    <p class="mb-2 text-gray-500 dark:text-gray-300 font-medium">برای این دوره هیچ
                                        فصلی
                                        تعریف
                                        نشده متاسفانه!</p>
                                    <p class="mb-4 text-gray-400 dark:text-gray-400 font-medium text-sm">
                                        میخوای یه فصل تعریف کنی اول؟
                                    </p>
                                    <div class="flex justify-center items-center space-x-4 rtl:space-x-reverse">
                                        <router-link
                                            :to="{ name: 'admin-course-details', params: { courseSlug: course.slug }, query: { section: 'episodes', createSection: 'true' } }"
                                            class="h-9 py-2 px-3 text-sm font-semibold text-gray-500 bg-white rounded-lg border border-gray-200 hover:bg-gray-100 focus:ring-2 ring-offset-1 ring-offset-white dark:ring-offset-gray-700 focus:outline-none focus:ring-primary-300 hover:text-gray-900 focus:z-10 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-500 dark:hover:text-white dark:hover:bg-gray-600 dark:focus:ring-gray-600">
                                            ایجاد فصل جدید</router-link>
                                        <router-link
                                            :to="{ name: 'admin-course-details', params: { courseSlug: course.slug } }"
                                            class="w-32 h-9 py-2 px-3 text-sm font-semibold text-center text-gray-700 bg-yellow-400 rounded-lg hover:bg-opacity-80 focus:ring-2 ring-offset-1 ring-offset-white dark:ring-offset-gray-700 focus:outline-none focus:ring-yellow-400">
                                            مشخصات دوره
                                        </router-link>
                                    </div>
                                </div>
        </BottomSheetDrawer>

        <!-- Processing Mode Selection Sheet (Local vs Server) -->
        <EpisodeProcessingModeSheet
            v-model="showProcessingModeSheet"
            :options="processOptions"
            :can-manage-advanced="canManageAllVideoOptions"
            @start="onProcessingModeSelected"
        />

        <!-- Leave Confirmation Modal when transfer or processing is active -->
        <BottomSheetDrawer
            v-model="showLeaveConfirmModal"
            :initialHeight="0.48"
            :maxHeight="0.65"
            :minHeight="0.35"
            :autoCloseOnMin="true"
            :closeOnBackdrop="false"
            :lockScroll="true"
            :panelClass="'bg-white dark:bg-gray-900 border-t border-gray-500/70 dark:border-gray-700/70 rounded-t-2xl lg:rounded-b-2xl lg:w-[32rem] shadow-[0_-8px_30px_rgba(15,23,42,0.35)]'"
            :contentClass="'px-4 pb-4 overflow-auto custom-scrollbar'"
            :backdropClass="'bg-gray-300/30 dark:bg-gray-500/30 backdrop-blur-sm'"
        >
            <div class="relative p-5 text-center" dir="rtl">
                <div class="rounded-2xl bg-rose-500/15 p-2.5 mb-3 mx-auto w-max text-rose-500">
                    <svg class="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>
                <h3 class="mb-2 text-base font-bold text-gray-900 dark:text-white">
                    آیا از خروج از این صفحه مطمئن هستید؟
                </h3>
                <p class="mb-5 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                    {{ leaveWarningMessage }}
                </p>
                <div class="flex justify-center gap-3">
                    <button
                        type="button"
                        class="h-10 px-5 text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 rounded-xl transition"
                        @click="cancelLeavePage">
                        انصراف و ماندن در صفحه
                    </button>
                    <button
                        type="button"
                        class="h-10 px-5 text-xs font-bold text-white bg-rose-500 hover:bg-rose-600 rounded-xl transition shadow-sm"
                        @click="confirmLeavePage">
                        تایید و خروج از صفحه
                    </button>
                </div>
            </div>
        </BottomSheetDrawer>
    </AdminMasterPage>
</template>
<script>
import { useAuthStore } from '@/stores/auth'
import AdminMasterPage from "@/views/page/admin/layouts/AdminMasterPage.vue";
import AdminFormStepperNav from "@/views/components/admin/AdminFormStepperNav.vue";
import { createStepperMixin, BTN_SECONDARY } from "@/views/components/admin/adminFormStepperMixin.js";
import PN from "persian-number";
import LoadingComponent from "@/views/components/LoadingComponent.vue";
import axiosInstance from "@/store/axiosInstance";
import axios from "axios";
import { toast } from "vue3-toastify";
import "vue3-toastify/dist/index.css";
import EditorComponent from "@/views/components/editor/EditorComponent.vue";
import { Listbox, ListboxButton, ListboxOptions, ListboxOption } from "@headlessui/vue";
import BottomSheetDrawer from "@/views/components/common/BottomSheetDrawer.vue";
import { consumePendingEpisodeVideo } from "@/utils/episodeUploadBridge.js";
import VideoProcessOptions from "@/views/components/admin/VideoProcessOptions.vue";
import AdminAttachmentsField from "@/views/components/admin/AdminAttachmentsField.vue";
import MediaStatusBadge from "@/views/components/admin/MediaStatusBadge.vue";
import EpisodeProcessingModeSheet from "@/views/components/admin/episode/EpisodeProcessingModeSheet.vue";
import AdminVideoPlayer from "@/views/components/admin/episode/AdminVideoPlayer.vue";
import { defaultProcessOptions, buildProcessRequestBody } from "@/utils/videoProcessOptions.js";
import { COURSE_PUBLISH_APPROVE_PERMS } from "@/utils/coursePublish";

const FORM_STEPS = [
    { id: "basic", label: "اطلاعات کلی", hint: "عنوان و انتشار" },
    { id: "details", label: "جزئیات آموزشی", hint: "توضیحات جلسه" },
    { id: "media", label: "فایل و رسانه", hint: "ویدیو و پیوست" },
    { id: "confirm", label: "تایید و ذخیره", hint: "بررسی نهایی" },
];

const stepperMixin = createStepperMixin();

export default {
		setup() { return { authStore: useAuthStore() } },
    mixins: [stepperMixin],
    components: {
        AdminMasterPage,
        AdminFormStepperNav,
        LoadingComponent,
        EditorComponent,
        Listbox, ListboxButton, ListboxOptions, ListboxOption,
        BottomSheetDrawer,
        VideoProcessOptions,
        AdminAttachmentsField,
        MediaStatusBadge,
        EpisodeProcessingModeSheet,
        AdminVideoPlayer,
    },
    data() {
        return {
            BTN_SECONDARY,
            FORM_STEPS,
            updateLoading: false,
            showUploadProgressModal: false,
            showSubmitWarningModal: false,
            oldVideo: "",
            oldAttachedFile: "",
            existingAttachs: [],
            attachmentUploading: false,
            savingAttachTitleId: null,
            removingAttachId: null,
            pendingAttachCount: 0,
            pendingAttachTitles: [],
            loading: false,
            course: null,
            episode: null,
            selectedSection: null,
            selectedOrder: null,
            orderOptions: null,
            course_id: null,
            courseSlug: this.$route.params.courseSlug,
            sectionSlug: this.$route.params.sectionSlug,
            episodeSlug: this.$route.params.episodeSlug,
            createdCourse: null,
            video_id: null,
            sourceHeight: null,
            sourceWidth: null,
            watermarkFile: null,
            processOptions: defaultProcessOptions(null),
            errors: null,
            title: "",
            english_title: "",
            description: "",
            meta_keywords: "",
            publish_date: "",
            publish: 0,
            lock: 0,
            video: null,
            videoDurationSeconds: 0,
            attached_file: null,
            videoPreview: {
                name: '',
                size: '',
                duration: '',
                thumbnail: ''
            },
            attachPreview: {
                name: '',
                size: '',
                ext: '',
            },
            progress: {
                video: {
                    percent: 0,
                    uploaded: 0,
                    total: 0,
                    speed: '',
                    completed: false
                },
                attached_file: {
                    percent: 0,
                    uploaded: 0,
                    total: 0,
                    speed: '',
                    completed: false
                },
            },
            controllers: {
                video: null,
                attached_file: null,
            },
            uploadStatus: {
                video: 'idle',
                attached_file: 'idle',
            },
            processingStatus: {
                video: 'idle',
            },
            processingMode: 'local',
            storageDisk: 'dl',
            localProcessingLoading: false,
            isLaunchingApp: false,
            localProcessTaskUuid: null,
            localProcessDeepLink: '',
            localProcessDownloadUrl: 'https://cdn.zanburak.ir/apps/local-video-processor-setup.exe',
            localProcessPhase: '',
            localProcessTaskStatus: 'idle',
            showProcessingModeSheet: false,
            showLeaveConfirmModal: false,
            pendingLeaveNext: null,
            pendingLeaveTarget: null,
            allowLeave: false,
            processingProgress: null,
            cancellingProcess: false,
            workerToken: null,
            workerOrigin: '',
            statusTimer: null,
            fileValidationRules: {
                video: {
                    maxSize: 2 * 1024 * 1024 * 1024,
                    types: ['video/mp4', 'video/x-matroska'],
                    extensions: ['.mp4', '.mkv'],
                    required: false,
                    errorKey: 'video',
                    label: 'ویدیو',
                },
                attached_file: {
                    maxSize: 200 * 1024 * 1024,
                    types: [
                        'application/pdf',
                        'text/plain',
                        'application/zip',
                        'application/x-zip-compressed',
                        'text/csv',
                        'image/png',
                        'image/jpeg', // jpg
                        'image/jpeg', // jpeg
                        'application/msword',
                        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                        'application/vnd.ms-word.document.macroEnabled.12',
                        'application/vnd.ms-excel',
                        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                        'application/vnd.ms-excel.sheet.macroEnabled.12',
                        'application/vnd.ms-powerpoint',
                        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                        'application/vnd.ms-powerpoint.presentation.macroEnabled.12'
                    ],
                    extensions: [
                        '.pdf', '.txt', '.zip', '.csv', '.png', '.jpg', '.jpeg',
                        '.doc', '.docx', '.docm', '.xls', '.xlsx', '.xlsm',
                        '.ppt', '.pptx', '.pptm'
                    ],
                    required: false,
                    errorKey: 'attached_file',
                    label: 'فایل پیوست',
                },
            },
            showSuccessEditModal: false,
            showErrorModal: false,
            continueToCreateModal: false,
            showForm: false,
            formSubmited: false,
            successModalShown: false,
        };
    },
    watch: {
        uploadStatus: {
            handler(newStatus) {
                if (!this.formSubmited) return;
                const selectedFiles = Object.keys(newStatus).filter(key => newStatus[key] !== 'idle')

                if (selectedFiles.length === 0) {
                    if (!this.successModalShown) {
                        this.showSuccessEditModal = true;
                        this.successModalShown = true;
                    }
                    return
                }

                const allReady = selectedFiles.every(statusKey => {
                    if (statusKey === 'video') {
                        return ['processing', 'processed'].includes(newStatus.video)
                    } else {
                        return newStatus[statusKey] === 'uploaded'
                    }
                })

                if (allReady) {
                    if (!this.successModalShown) {
                        this.showUploadProgressModal = false;
                        this.showSuccessEditModal = true;
                        this.successModalShown = true;
                    }
                }
            },
            deep: true
        }
    },
    computed: {
        canDirectPublish() {
            return this.$can ? this.$can(COURSE_PUBLISH_APPROVE_PERMS) : true;
        },
        canManageAllVideoOptions() {
            return this.$can ? this.$can(['courses.view.any', 'courses.update.any', 'courses.view', 'courses.update']) : false;
        },
        confirmSummary() {
            return [
                { label: "عنوان فارسی", value: this.title },
                { label: "عنوان انگلیسی", value: this.english_title, ltr: true },
                { label: "فصل", value: this.selectedSection?.title },
                { label: "شماره جلسه", value: this.selectedOrder },
                { label: "انتشار", value: String(this.publish) === "1" ? "منتشر شده" : "پیش‌نویس" },
                { label: "دسترسی", value: String(this.lock) === "1" ? "قفل" : "عمومی" },
                { label: "ویدیو", value: this.videoStatusLabel },
                { label: "پیوست‌ها", value: this.attachmentSummaryLabel },
            ];
        },
        videoStatusLabel() {
            if (this.uploadStatus.video === "local-processing") {
                return `در حال پردازش محلی... ${Math.round(this.processingProgress || 0)}%`;
            }
            if (this.uploadStatus.video === "local-pending") return "آماده پردازش محلی";
            if (this.uploadStatus.video === "processed") return "آپلود و پردازش شده";
            if (this.uploadStatus.video === "processing") {
                return typeof this.processingProgress === 'number'
                    ? `در حال پردازش... ${this.processingProgress}%`
                    : `در حال پردازش...`;
            }
            if (this.uploadStatus.video === "queued") return "در صف پردازش";
            if (this.uploadStatus.video === "uploaded") return "آپلود شده؛ در انتظار پردازش";
            if (this.uploadStatus.video === "uploading") return `در حال آپلود... ${this.progress.video.percent}%`;
            if (this.uploadStatus.video === "pending") return "در انتظار آپلود";
            if (this.oldVideo && !this.video) return "ویدیوی موجود";
            if (this.video) return this.videoPreview.name || "انتخاب شده";
            return "—";
        },
        localPhaseText() {
            switch (this.localProcessPhase) {
                case 'upload_raw':
                case 'raw_uploading':
                    return 'مرحله ۱ از ۳: آپلود ویدیوی خام به هاست استاتیک...';
                case 'encode':
                case 'encoding':
                    return 'مرحله ۲ از ۳: فشرده‌سازی و تبدیل کیفیت‌ها با FFmpeg محلی...';
                case 'preparing_files':
                    return 'آماده‌سازی بسته‌های خروجی...';
                case 'upload_stream':
                case 'uploading':
                    return 'مرحله ۳ از ۳: آپلود خروجی‌های تبدیل‌شده و استریم HLS...';
                case 'complete':
                case 'completed':
                    return 'پردازش با موفقیت پایان یافت.';
                default:
                    return 'در حال پردازش با Local Video Processor...';
            }
        },
        leaveWarningMessage() {
            if (this.uploadStatus.video === 'local-processing') {
                return 'ویدیو توسط نرم‌افزار Local Video Processor در حال پردازش و آپلود مستقیم به هاست استاتیک است. خروج از این صفحه ممکن است مشاهده پیشرفت زنده را مختل کند.';
            }
            if (this.uploadStatus.video === 'uploading') {
                return 'ویدیو هم‌اکنون در حال آپلود به سرور است. با خروج از این صفحه، فرآیند آپلود متوقف و لغو خواهد شد.';
            }
            if (['queued', 'processing'].includes(this.uploadStatus.video)) {
                return 'ویدیو در حال حاضر روی سرور ورکر در حال پردازش است. در صورت خروج از صفحه، پیگیری زنده وضعیت متوقف می‌شود.';
            }
            if (this.attachmentUploading) {
                return 'فایل پیوست در حال آپلود است. با خروج از صفحه فرآیند آپلود لغو می‌شود.';
            }
            return 'فرآیند انتقال یا پردازش فایل در حال انجام است. آیا واقعاً می‌خواهید خارج شوید؟';
        },
        canStartProcessing() {
            const outs = this.processOptions?.outputs || [];
            if (!outs.length) return false;
            if (outs.includes('stream') && !(this.processOptions?.stream_qualities?.length || this.processOptions?.qualities?.length)) {
                return false;
            }
            if (outs.includes('download') && !(this.processOptions?.download_qualities?.length || this.processOptions?.qualities?.length)) {
                return false;
            }
            const wm = this.processOptions?.watermark;
            if (wm?.enabled && wm.type === 'text' && !String(wm.text || '').trim()) {
                return false;
            }
            if (wm?.enabled && wm.type === 'image' && !this.watermarkFile) {
                return false;
            }
            return true;
        },
        hasActiveFileTransfer() {
            const videoActive = this.video && ["uploading", "queued", "processing", "uploaded", "local-processing"].includes(this.uploadStatus.video);
            return videoActive || this.attachmentUploading;
        },
        attachmentSummaryLabel() {
            const names = [
                ...(this.existingAttachs || []).map((row) => row.title).filter(Boolean),
                ...(this.pendingAttachTitles || []),
            ];
            return names.length ? names.join("، ") : "—";
        },
        uploadProgressTitle() {
            return this.formSubmited ? "جلسه ذخیره شد" : "فایل‌ها در حال آپلود و پردازش";
        },
        uploadProgressSubtitle() {
            if (this.formSubmited) {
                if (this.uploadStatus.video === "local-processing") {
                    return "پردازش و آپلود توسط نرم‌افزار محلی در حال انجام است؛ صفحه را باز نگه دارید.";
                }
                return "آپلود و پردازش در پس‌زمینه ادامه دارد.";
            }
            if (this.uploadStatus.video === "local-processing") {
                return "ویدیو توسط نرم‌افزار محلی در حال پردازش و آپلود مستقیم به هاست استاتیک است.";
            }
            if (["queued", "processing", "uploaded"].includes(this.uploadStatus.video)) {
                return "ویدیو در حال پردازش است؛ می‌توانید سایر فیلدها را تکمیل کنید.";
            }
            return "آپلود در جریان است؛ می‌توانید این پنجره را ببندید و کار خود را ادامه دهید.";
        },
        metaKeywordsCount() {
            if (!this.meta_keywords) return 0;
            const keywords = this.meta_keywords.split(',').map(k => k.trim()).filter(k => k);
            return keywords.length;
        },
        priceInWords() {
            return this.price ? PN.convert(parseInt(this.price.replace(/,/g, ""))) : "";
        },
        isLoggedin() {
            return this.authStore.status.loggedIn;
        },
        currentUser() {
            return this.authStore.status.userInfo;
        },
    },
    methods: {
        async loadVideoSettings() {
            try {
                const res = await axiosInstance.get('admin/video-settings');
                const s = res.data?.settings;
                if (!s) return;
                if (s.max_video_size_mb && this.fileValidationRules?.video) {
                    this.fileValidationRules.video.maxSize = Number(s.max_video_size_mb) * 1024 * 1024;
                }
                if (s.max_attachment_size_mb && this.fileValidationRules?.attached_file) {
                    this.fileValidationRules.attached_file.maxSize = Number(s.max_attachment_size_mb) * 1024 * 1024;
                }
                if (Array.isArray(s.allowed_video_extensions) && s.allowed_video_extensions.length && this.fileValidationRules?.video) {
                    this.fileValidationRules.video.extensions = s.allowed_video_extensions;
                }
                if (Array.isArray(s.allowed_attachment_extensions) && s.allowed_attachment_extensions.length && this.fileValidationRules?.attached_file) {
                    this.fileValidationRules.attached_file.extensions = s.allowed_attachment_extensions;
                }
                const isAdmin = this.canManageAllVideoOptions;
                this.storageDisk = isAdmin ? (s.default_storage_disk || 'dl') : (s.default_storage_disk || 'dl');
                this.processingMode = isAdmin ? (s.default_processing_mode || 'local') : 'local';
                this.processOptions = {
                    ...this.processOptions,
                    outputs: Array.isArray(s.default_outputs) && s.default_outputs.length ? s.default_outputs : ['stream'],
                    stream_qualities: Array.isArray(s.default_stream_qualities) && s.default_stream_qualities.length ? s.default_stream_qualities : this.processOptions.stream_qualities,
                    download_qualities: Array.isArray(s.default_download_qualities) ? s.default_download_qualities : [],
                    storage_disk: this.storageDisk,
                    thumbnails_enabled: !!s.default_thumbnails_enabled,
                    watermark: {
                        ...(this.processOptions.watermark || {}),
                        ...(s.default_watermark || {}),
                    },
                };
            } catch (e) {
                // Keep built-in defaults
            }
        },
        showToast(message, isError = false) {
            const opts = {
                theme: "colored",
                hideProgressBar: false,
                rtl: localStorage.getItem("direction") === "rtl",
                bodyClassName: "font-YekanBakh",
                toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                transition: toast.TRANSITIONS.BOUNCE,
                position: toast.POSITION.BOTTOM_RIGHT,
            };
            if (isError) toast.error(message, opts);
            else toast.success(message, opts);
        },
        validateFormStep(stepIndex) {
            const stepId = this.FORM_STEPS[stepIndex]?.id;
            if (stepId === "basic") {
                const missing = [];
                if (!this.title?.trim()) missing.push("عنوان فارسی");
                if (!this.english_title?.trim()) missing.push("عنوان انگلیسی");
                if (missing.length) {
                    this.showToast(`لطفاً فیلدهای الزامی را تکمیل کنید: ${missing.join("، ")}`, true);
                    return false;
                }
            }
            return true;
        },
        applyPendingVideo() {
            const pending = consumePendingEpisodeVideo();
            if (!pending) return;
            this.video = pending.file;
            if (pending.preview) {
                this.videoPreview = { ...pending.preview };
            }
            const opts = pending.options || {};
            this.processingMode = opts.processingMode || 'local';
            this.storageDisk = opts.storageDisk || 'static';
            if (this.processOptions) {
                this.processOptions.storage_disk = this.storageDisk;
            }
            this.uploadStatus.video = this.processingMode === 'local' ? 'local-pending' : 'pending';
            if (this.episode?.id) {
                this.currentStep = this.FORM_STEPS.findIndex((s) => s.id === "media");
            }
        },
        onProcessingModeSelected(data) {
            const { mode, storageDisk } = data;
            this.processingMode = mode || 'local';
            this.storageDisk = storageDisk || 'static';
            if (this.processOptions) {
                this.processOptions.storage_disk = this.storageDisk;
            }
            this.showProcessingModeSheet = false;
            if (this.video) {
                this.uploadStatus.video = this.processingMode === 'local' ? 'local-pending' : 'pending';
            }
            this.showToast(`شیوه پردازش بر روی ${this.processingMode === 'local' ? 'پردازش محلی (Local Video Processor)' : 'سرور ورکر (Server Worker)'} تنظیم شد.`);
        },
        goToStep(index) {
            const steps = this.FORM_STEPS;
            if (index > this.currentStep && !this.validateFormStep(this.currentStep)) return;
            if (this.currentStepId === "media" && index > this.currentStep) {
                this.startPendingMediaUploads();
            }
            if (index >= 0 && index < steps.length) {
                this.currentStep = index;
            }
        },
        nextStep() {
            if (!this.validateFormStep(this.currentStep)) return;
            this.startPendingMediaUploads();
            if (this.currentStep < this.FORM_STEPS.length - 1) this.currentStep += 1;
        },
        startPendingMediaUploads() {
            if (!this.episode?.id || this.currentStepId !== "media") return;
            let started = false;
            if (this.pendingAttachmentCount()) {
                this.uploadPendingAttachments(this.episode.id);
                started = true;
            }
            if (started) {
                this.showToast("آپلود پیوست‌ها در پس‌زمینه ادامه دارد؛ می‌توانید به مراحل بعدی بروید.");
            }
        },
        async initFromSlug() {
            this.loading = true;
            try {
                const response = await axiosInstance.post(`admin/course/${this.courseSlug}/section/${this.sectionSlug}/episode/${this.episodeSlug}/edit`);
                this.course = response.data.course;
                this.episode = response.data.episode;

                // pick section by URL or fallback to last
                const section = this.course.sections.find(sec => sec.slug === this.sectionSlug) || this.course.sections[this.course.sections.length - 1];
                this.selectedSection = section;

                // populate form fields
                this.title = this.episode.title || '';
                this.english_title = this.episode.english_title || '';
                this.description = this.episode.description || '';
                this.meta_keywords = this.episode.meta_keywords || '';
                this.publish_date = this.episode.publish_date || '';
                this.publish = this.episode.publish ? 1 : 0;
                this.lock = this.episode.lock ? 1 : 0;

                // Handle video data - don't set videoPreview for existing videos
                if (this.episode.video) {
                    this.oldVideo = this.episode.video;
                    this.uploadStatus.video = 'uploaded';
                    // Don't set videoPreview for existing videos - let the video player show
                }

                // Handle video processing status
                if (this.episode.video_status) {
                    this.processingStatus.video = this.episode.video_status;

                    // Set uploadStatus based on processing status
                    if (this.episode.video_status === 'processed') {
                        this.uploadStatus.video = 'processed';
                    } else if (this.episode.video_status === 'failed') {
                        this.uploadStatus.video = 'processing-error';
                    } else if (this.episode.video_status === 'queued') {
                        this.uploadStatus.video = 'queued';
                    } else if (this.episode.video_status === 'processing') {
                        this.uploadStatus.video = 'processing';
                    }
                }

                // Handle video ID for status polling
                if (this.episode.video_id) {
                    this.video_id = this.episode.video_id;
                    if (typeof this.episode.video_progress === 'number') {
                        this.processingProgress = this.episode.video_progress;
                    }
                    // Start status polling if video is not fully processed yet
                    if (this.processingStatus.video && this.processingStatus.video !== 'processed' && this.processingStatus.video !== 'failed') {
                        this.startStatusPolling(this.video_id);
                    }
                }

                // Handle attachment data
                this.existingAttachs = this.episode.attachs || (this.episode.attach ? [this.episode.attach] : []);
                if (this.episode.attach) {
                    this.oldAttachedFile = this.episode.attach;
                    this.uploadStatus.attached_file = 'uploaded';
                }

                // prepare ordering options and set current order
                this.prepareOrderOptions();
                this.selectedOrder = this.episode.order;

                this.applyPendingVideo();

            } catch (error) {
                console.error(error);
            } finally {
                this.loading = false;
            }
        },
        async getInitData() {
            this.continueToCreateModal = false;
            this.loading = true;
            await axiosInstance
                .post(`admin/course/${this.courseSlug}/dataForCreateEpisode`)
                .then((response) => {
                    this.course = response.data.course;
                    if (response.data.course.sections.length === 0) {
                        this.showErrorModal = true
                        return;
                        // alert("برای این دوره هنوز فصلی ایجاد نشده است، لطفا ابتدا یک فصل ایجاد کنید.")
                    }
                    // console.log(response.data);

                    this.lock = response.data.course.type === 'free' ? 0 : 1;

                    const defaultSection = this.course.sections.find(sec => sec.slug === this.$route.params.sectionSlug);
                    this.selectedSection = defaultSection ? defaultSection : this.course.sections[this.course.sections.length - 1];
                    this.prepareOrderOptions();

                    // when editing, preload episode by slug and fill form instead of creating
                    this.initFromSlug();

                })
                .catch((error) => {
                    console.error(error);
                })
                .finally(() => {
                    this.loading = false;
                });
        },


        prepareOrderOptions() {
            const sections = this.course.sections;
            const currentIndex = sections.findIndex(sec => sec.id === this.selectedSection.id);

            let minOrder = 1;
            for (let i = currentIndex - 1; i >= 0; i--) {
                const prevOrders = sections[i].episodes.map(ep => ep.order);
                if (prevOrders.length) {
                    minOrder = Math.max(...prevOrders) + 1;
                    break;
                }
            }

            let maxOrder;
            for (let i = currentIndex + 1; i < sections.length; i++) {
                const nextOrders = sections[i].episodes.map(ep => ep.order);
                if (nextOrders.length) {
                    maxOrder = Math.min(...nextOrders);
                    break;
                }
            }
            if (!maxOrder) {
                const allOrders = sections.flatMap(sec => sec.episodes.map(ep => ep.order));
                maxOrder = allOrders.length ? Math.max(...allOrders) + 1 : 1;
            }

            if (minOrder >= maxOrder) {
                this.orderOptions = [minOrder];
            } else {
                this.orderOptions = [];
                for (let i = minOrder; i <= maxOrder; i++) {
                    this.orderOptions.push(i);
                }
            }

            this.selectedOrder = maxOrder;
        },

        filterInputEnglishTitle() {
            this.english_title = this.english_title.replace(/[^a-zA-Z0-9 _-]/g, "");
        },

        handleChangeTag(tags) {
            this.tags = tags;
        },

        onInputPrice() {
            const rawNumber = this.formattedPrice.replace(/[^0-9]/g, "");
            this.formattedPrice = rawNumber.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
            this.price = rawNumber;
        },

        formatFileSize(bytes, decimal = 1, lang = 'en') {
            const units = {
                fa: ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت'],
                en: ['B', 'KB', 'MB', 'GB']
            };

            const selectedUnits = units[lang] || units['en'];

            if (bytes < 1024) {
                return `${bytes} ${selectedUnits[0]}`;
            }
            if (bytes < 1024 * 1024) {
                return `${(bytes / 1024).toFixed(decimal)} ${selectedUnits[1]}`;
            }
            if (bytes < 1024 * 1024 * 1024) {
                return `${(bytes / (1024 * 1024)).toFixed(decimal)} ${selectedUnits[2]}`;
            }
            return `${(bytes / (1024 * 1024 * 1024)).toFixed(decimal)} ${selectedUnits[3]}`;
        },

        formatDuration(seconds) {
            const h = String(Math.floor(seconds / 3600)).padStart(2, '0');
            const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
            const s = String(Math.floor(seconds % 60)).padStart(2, '0');
            return `${h}:${m}:${s}`;
        },

        openVideoPicker() {
            const input = this.$refs.video;
            if (input && typeof input.click === 'function') {
                input.click();
            }
        },

        handleVideo(e) {
            const file = (e.target?.files?.[0]) || (e.dataTransfer?.files?.[0]);
            if (!file) return;
            if (!this.validateFile(file, 'video')) {
                this.video = null;
                return;
            }

            // If there's an existing video, clear the old one first
            if (this.episode && this.episode.video) {
                this.episode.video = null;
                this.video_id = null;
                if (this.statusTimer) {
                    clearInterval(this.statusTimer);
                    this.statusTimer = null;
                }
            }

            this.video = file;
            this.processingMode = this.canManageAllVideoOptions ? (this.processingMode || 'local') : 'local';
            this.storageDisk = this.canManageAllVideoOptions ? (this.storageDisk || 'dl') : 'dl';
            this.uploadStatus.video = this.processingMode === 'local' ? 'local-pending' : 'pending';
            this.processingStatus.video = 'idle';
            this.showProcessingModeSheet = true;

            const url = URL.createObjectURL(file);
            const video = document.createElement("video");
            video.src = url;
            video.currentTime = 1;
            video.muted = true;

            video.addEventListener("loadedmetadata", () => {
                if (video.videoHeight > 0) {
                    this.sourceHeight = video.videoHeight;
                    this.sourceWidth = video.videoWidth;
                }
                if (Number.isFinite(video.duration) && video.duration > 0) {
                    this.videoDurationSeconds = Math.floor(video.duration);
                }
            });

            video.addEventListener("loadeddata", () => {
                const canvas = document.createElement("canvas");
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const thumbnail = canvas.toDataURL("image/jpeg");

                if (video.videoHeight > 0) {
                    this.sourceHeight = video.videoHeight;
                    this.sourceWidth = video.videoWidth;
                }
                if (Number.isFinite(video.duration) && video.duration > 0) {
                    this.videoDurationSeconds = Math.floor(video.duration);
                }

                this.videoPreview = {
                    name: file.name,
                    size: file.size,
                    duration: this.formatDuration(Math.floor(video.duration)),
                    thumbnail: thumbnail,
                    url: url,
                };

                URL.revokeObjectURL(url);
            });
        },

        handleAttach(e) {
            const file = (e.target?.files?.[0]) || (e.dataTransfer?.files?.[0]);
            if (!file) return;
            if (!this.validateFile(file, 'attached_file')) {
                this.attached_file = null;
                return;
            }

            this.attached_file = file;
            this.uploadStatus.attached_file = 'pending';

            const ext = file.name.split(".").pop().toLowerCase();
            this.attachPreview = {
                name: file.name,
                ext: ext,
                size: this.formatFileSize(file.size),
            };
        },

        async removeAttach() {
            try {
                // Cancel any ongoing upload
                this.cancelUpload('attached_file')
                this.uploadStatus.attached_file = 'idle';
                this.attached_file = null;
                if (this.$refs.attached_file) this.$refs.attached_file.value = null;
                this.attachPreview = {
                    name: '',
                    ext: '',
                    size: ''
                }
            } catch (error) {
                console.error('Error removing selected attachment:', error);
                toast.error('خطا در حذف فایل انتخاب شده', {
                    theme: "colored",
                    hideProgressBar: false,
                    rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                    bodyClassName: "font-YekanBakh",
                    toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                    transition: toast.TRANSITIONS.BOUNCE,
                    position: toast.POSITION.BOTTOM_RIGHT,
                });
            }
        },


        resetForm() {
            this.title = "";
            this.english_title = "";
            this.description = "";
            this.meta_keywords = "";
            this.publish_date = "";
            this.publish = 0;
            this.lock = 0;
            this.removeVideo();
            this.$refs.attachmentsField?.reset?.();
            this.pendingAttachCount = 0;
            this.pendingAttachTitles = [];
            this.$refs.description.reset();

        },

        submit() {
            if (!this.validateFormStep(0)) {
                this.currentStep = 0;
                return;
            }
            this.doSubmit();
        },
        doSubmit() {
            this.showSubmitWarningModal = false;
            this.updateLoading = true;
            this.loading = true;
            this.errors = null;

            if (this.video && !this.validateFile(this.video, "video")) {
                this.updateLoading = false;
                this.loading = false;
                return;
            }

            axiosInstance.post(`admin/course/${this.course.slug}/updateEpisode`, {
                title: this.title,
                english_title: this.english_title,
                description: this.description,
                meta_keywords: this.meta_keywords || null,
                publish_date: this.publish_date,
                publish: this.publish,
                lock: this.lock,
                order: this.selectedOrder,
                section_id: this.selectedSection.id,
                episode_id: this.episode.id,
            }).then((response) => {
                this.formSubmited = true;

                // Start uploads/processing for video that is selected but not yet uploaded/processed
                const hasPendingVideo = this.video && (this.uploadStatus.video === 'pending' || this.uploadStatus.video === 'local-pending');

                if (hasPendingVideo) {
                    if (this.processingMode === 'local') {
                        this.startLocalProcessing();
                    } else {
                        this.uploadFile(this.episode.id, "video");
                    }
                }

                if (this.pendingAttachmentCount()) {
                    this.uploadPendingAttachments(this.episode.id);
                }

                const willUploadVideo = hasPendingVideo;
                const willUploadAttach = this.pendingAttachmentCount() > 0 || this.attachmentUploading;
                const transferInProgress = (this.video && ["uploading", "queued", "processing", "uploaded", "local-processing"].includes(this.uploadStatus.video))
                    || this.attachmentUploading;

                if (willUploadVideo || willUploadAttach || transferInProgress) {
                    this.showUploadProgressModal = true;
                    this.showToast("جلسه با موفقیت ذخیره شد؛ فرآیند آپلود و پردازش آغاز گردید.");
                } else {
                    this.showToast("ویرایش با موفقیت انجام شد.");
                    if (!this.video && !this.pendingAttachmentCount()) {
                        this.showSuccessEditModal = true;
                        this.successModalShown = true;
                    }
                }

            }).catch((error) => {
                this.errors = {
                    ...this.errors,
                    ...error.response?.data?.errors
                };
                this.goToFirstErrorStep(this.errors, {
    title: 0, slug: 0, type: 0, is_free: 0, status: 0, is_published: 0, published_at: 0, sort_order: 0, number: 0,
    description: 1, body: 1, summary: 1, content: 1,
    video: 2, file: 2, attachments: 2, duration: 2, video_url: 2,
}, 0);
                console.error('Episode update failed:', this.errors);
                this.showToast("خطا در ذخیره جلسه", true);
            }).finally(() => {
                this.updateLoading = false;
                this.loading = false;
            });
        },
        confirmSubmitWithUpload() {
            this.showSubmitWarningModal = false;
            this.showUploadProgressModal = true;
            this.doSubmit();
        },

        pendingAttachmentCount() {
            return this.$refs.attachmentsField?.pendingForUpload?.()?.length || this.pendingAttachCount || 0;
        },
        onPendingAttachChange(files) {
            const pending = (files || []).filter((item) => item.status !== 'uploaded');
            this.pendingAttachCount = pending.length;
            this.pendingAttachTitles = pending.map((item) => item.title).filter(Boolean);
        },
        async uploadPendingAttachments(episodeId) {
            const field = this.$refs.attachmentsField;
            if (!field || !field.pendingForUpload().length) return;
            this.attachmentUploading = true;
            try {
                await field.uploadAll(async (item, onProgress) => {
                    const file = item.file;
                    const formData = new FormData();
                    formData.append('episode_id', episodeId);
                    formData.append('file', file);
                    formData.append('title', item.title || file.name);
                    formData.append('filename', file.name);
                    formData.append('mime', file.type || 'application/octet-stream');
                    formData.append('size', file.size);
                    await axiosInstance.post(`admin/course/${this.courseSlug}/episode/uploadAttachedFile`, formData, {
                        headers: { 'Content-Type': 'multipart/form-data' },
                        timeout: 3600 * 1000,
                        onUploadProgress: (progressEvent) => {
                            const { loaded, total } = progressEvent;
                            onProgress(total ? Math.round((loaded * 100) / total) : 0);
                        },
                    });
                });
                const response = await axiosInstance.post(`admin/course/${this.courseSlug}/section/${this.sectionSlug}/episode/${this.episodeSlug}/edit`);
                this.existingAttachs = response.data.episode?.attachs || [];
                this.pendingAttachCount = 0;
                this.pendingAttachTitles = [];
            } finally {
                this.attachmentUploading = false;
            }
        },
        async removeExistingAttach(item) {
            if (!item?.id || !this.episode?.id) return;
            this.removingAttachId = item.id;
            try {
                await axiosInstance.post(`admin/course/${this.courseSlug}/episode/removeFile`, {
                    episode_id: this.episode.id,
                    file_type: 'attached_file',
                    attach_id: item.id,
                });
                this.existingAttachs = this.existingAttachs.filter((row) => row.id !== item.id);
                this.showToast('فایل پیوست حذف شد.');
            } catch (error) {
                this.showToast(error?.response?.data?.message || 'خطا در حذف فایل پیوست', true);
            } finally {
                this.removingAttachId = null;
            }
        },
        async updateExistingAttachTitle(item, title) {
            if (!item?.id || !this.episode?.id || !title) return;
            this.savingAttachTitleId = item.id;
            try {
                const res = await axiosInstance.post(`admin/course/${this.courseSlug}/episode/updateAttachedFile`, {
                    episode_id: this.episode.id,
                    attach_id: item.id,
                    title,
                });
                this.existingAttachs = this.existingAttachs.map((row) => row.id === item.id ? { ...row, ...res.data.attach, _editTitle: undefined } : row);
                this.showToast('نام فایل ذخیره شد.');
            } catch (error) {
                this.showToast(error?.response?.data?.message || 'خطا در ذخیره نام فایل', true);
            } finally {
                this.savingAttachTitleId = null;
            }
        },

        async uploadFile(episodeId, fileType) {
            const file = this[fileType];
            if (!file) return;

            if (this.controllers[fileType]) {
                this.controllers[fileType].abort();
            }

            const controller = new AbortController();
            this.controllers[fileType] = controller;
            // reset success modal guard for a new upload batch
            this.successModalShown = false;
            this.uploadStatus[fileType] = 'uploading';

            try {
                let workerRes;
                if (fileType === 'attached_file') {
                    // Direct upload to main server for attachments
                    const formData = new FormData();
                    formData.append('episode_id', episodeId);
                    formData.append('file', file);
                    formData.append('title', file.name);
                    formData.append('filename', file.name);
                    formData.append('mime', file.type || 'application/octet-stream');
                    formData.append('size', file.size);
                    workerRes = await axiosInstance.post(`admin/course/${this.courseSlug}/episode/uploadAttachedFile`, formData, {
                        headers: { 'Content-Type': 'multipart/form-data' },
                        timeout: 3600 * 1000,
                        signal: controller.signal,
                        onUploadProgress: (progressEvent) => {
                            const { loaded, total } = progressEvent;
                            this.progress[fileType] = {
                                percent: total ? Math.round((loaded * 100) / total) : 0,
                                uploaded: loaded,
                                total: total,
                                speed: '',
                                lastTime: Date.now(),
                                lastUploaded: loaded,
                            };
                        },
                    });
                } else {
                // 1) Init-upload on backend
                let initUrl = '';
                let initBody = { filename: file.name, mime: file.type, size: file.size };
                if (fileType === 'video') {
                    initUrl = 'admin/video/upload';
                    initBody.course_id = this.course.id;
                    initBody.episode_id = episodeId;
                    initBody.storage_disk = this.processOptions?.storage_disk || 'dl';
                }

                const initRes = await axiosInstance.post(initUrl, initBody);
                const { uploadPath, uploadToken, workerUploadUrl } = initRes.data;
                if (fileType === 'video') {
                    this.workerToken = uploadToken;
                    try { this.workerOrigin = new URL(workerUploadUrl).origin; } catch (e) { this.workerOrigin = ''; }
                }

                if (fileType === 'video') {
                    const { uploadVideoInChunks } = await import('@/utils/chunkedVideoUpload.js');
                    const data = await uploadVideoInChunks({
                        file,
                        uploadPath,
                        uploadToken,
                        workerUploadUrl,
                        signal: controller.signal,
                        onProgress: (percent) => {
                            const now = Date.now();
                            const loaded = Math.round((percent / 100) * file.size);
                            const timeElapsed = (now - (this.progress[fileType]?.lastTime || now)) / 1000;
                            const bytesUploaded = loaded - (this.progress[fileType]?.lastUploaded || 0);
                            const speed = timeElapsed > 0 ? bytesUploaded / timeElapsed : 0;
                            this.progress[fileType] = {
                                percent,
                                uploaded: loaded,
                                total: file.size,
                                speed: this.formatFileSize(speed) + '/s',
                                lastTime: now,
                                lastUploaded: loaded,
                            };
                        },
                    });
                    workerRes = { data };
                }
                }

                this.progress[fileType].completed = true;
                this.uploadStatus[fileType] = 'uploaded';

                if (fileType === 'video' && workerRes?.data?.video_id) {
                    this.video_id = workerRes.data.video_id;
                    this.uploadStatus.video = 'uploaded';
                    this.processingStatus.video = 'idle';
                    this.processingProgress = 0;
                    if (workerRes.data.height) {
                        this.sourceHeight = Number(workerRes.data.height) || this.sourceHeight;
                    }
                    // Fresh upload → encode from local inbox immediately (no FTP re-download).
                    if (this.canStartProcessing) {
                        this.startProcessing(this.video_id);
                    }
                }

                let type = '';
                if (fileType === 'video') type = 'ویدیو';
                else if (fileType === 'attached_file') type = 'فایل پیوست';

                toast.success(`${type} با موفقیت آپلود شد.`, {
                    theme: 'colored',
                    hideProgressBar: false,
                    rtl: localStorage.getItem('direction') == 'rtl' ? true : false,
                    bodyClassName: 'font-YekanBakh',
                    toastClassName: 'rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0',
                    transition: toast.TRANSITIONS.BOUNCE,
                    position: toast.POSITION.BOTTOM_RIGHT,
                });

            } catch (error) {
                if (controller.signal.aborted || error?.name === 'AbortError' || error?.code === 'ERR_CANCELED') {
                    this.uploadStatus[fileType] = 'pending';

                } else {
                    this.uploadStatus[fileType] = 'error';
                    console.error(`${fileType} upload failed:`, error);
                    const serverMsg = error?.response?.data?.message
                        || error?.response?.data?.error
                        || error?.message
                        || 'آپلود ناموفق بود';
                    toast.error(serverMsg, {
                        theme: 'colored',
                        hideProgressBar: false,
                        rtl: localStorage.getItem('direction') == 'rtl' ? true : false,
                        bodyClassName: 'font-YekanBakh',
                        toastClassName: 'rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0',
                        transition: toast.TRANSITIONS.BOUNCE,
                        position: toast.POSITION.BOTTOM_RIGHT,
                    });
                }
            } finally {
                // Reset progress
                this.controllers[fileType] = null;
                this.progress[fileType] = {
                    percent: 0,
                    uploaded: 0,
                    total: 0,
                    speed: '',
                };
            }
        },

        cancelUpload(fileType) {
            if (this.controllers[fileType]) {
                this.controllers[fileType].abort();
                this.controllers[fileType] = null;
                this.progress[fileType] = {
                    percent: 0,
                    uploaded: 0,
                    total: 0,
                    speed: '',
                    completed: false
                };
                this.uploadStatus[fileType] = 'pending';
                toast.info(fileType === 'video' ? 'آپلود ویدیو لغو شد.' : 'آپلود لغو شد.', {
                    theme: "colored",
                    hideProgressBar: false,
                    rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                    bodyClassName: "font-YekanBakh",
                    toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                    transition: toast.TRANSITIONS.BOUNCE,
                    position: toast.POSITION.BOTTOM_RIGHT,
                });
            }
        },

        async cancelProcessing(videoId) {
            if (!videoId || this.cancellingProcess) return;
            this.cancellingProcess = true;
            try {
                await axiosInstance.post(`admin/video/process/${videoId}/cancel`, {}, { timeout: 30 * 1000 });
                this.uploadStatus.video = 'uploaded';
                this.processingStatus.video = 'idle';
                this.processingProgress = null;
                if (this.statusTimer) {
                    clearInterval(this.statusTimer);
                    this.statusTimer = null;
                }
                toast.success('پردازش لغو شد.', {
                    theme: "colored",
                    hideProgressBar: false,
                    rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                    bodyClassName: "font-YekanBakh",
                    toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                    transition: toast.TRANSITIONS.BOUNCE,
                    position: toast.POSITION.BOTTOM_RIGHT,
                });
            } catch (error) {
                console.error('Cancel processing failed:', error);
                toast.error(error?.response?.data?.message || 'لغو پردازش ناموفق بود', {
                    theme: "colored",
                    hideProgressBar: false,
                    rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                    bodyClassName: "font-YekanBakh",
                    toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                    transition: toast.TRANSITIONS.BOUNCE,
                    position: toast.POSITION.BOTTOM_RIGHT,
                });
            } finally {
                this.cancellingProcess = false;
            }
        },

        startProcessing(videoId) {
            if (!videoId) return;
            // If we already have live progress, just poll — don't re-queue / reset.
            if (
                this.uploadStatus.video === 'processing'
                || (typeof this.processingProgress === 'number' && this.processingProgress > 0 && this.uploadStatus.video !== 'processed' && this.uploadStatus.video !== 'processing-error')
            ) {
                this.startStatusPolling(videoId);
                toast.info('پردازش در حال اجراست؛ وضعیت در حال بروزرسانی است.', {
                    theme: "colored",
                    hideProgressBar: false,
                    rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                    bodyClassName: "font-YekanBakh",
                    toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                    transition: toast.TRANSITIONS.BOUNCE,
                    position: toast.POSITION.BOTTOM_RIGHT,
                });
                return;
            }

            this.uploadStatus.video = 'queued';
            this.processingStatus.video = 'queued';
            axiosInstance.post(
                `admin/video/process/${videoId}`,
                buildProcessRequestBody(this.processOptions, this.watermarkFile),
                { timeout: 60 * 1000 }
            )
                .then((res) => {
                    const status = res.data?.status || 'queued';
                    const progress = res.data?.progress;
                    if (typeof progress === 'number') this.processingProgress = progress;
                    if (status === 'processing') {
                        this.uploadStatus.video = 'processing';
                        this.processingStatus.video = 'processing';
                        toast.info("ویدیو در حال پردازش است.", {
                            theme: "colored",
                            hideProgressBar: false,
                            rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                            bodyClassName: "font-YekanBakh",
                            toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                            transition: toast.TRANSITIONS.BOUNCE,
                            position: toast.POSITION.BOTTOM_RIGHT,
                        });
                    } else {
                        this.uploadStatus.video = 'queued';
                        this.processingStatus.video = 'queued';
                        toast.info("پردازش ویدیو در صف قرار گرفت.", {
                            theme: "colored",
                            hideProgressBar: false,
                            rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                            bodyClassName: "font-YekanBakh",
                            toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                            transition: toast.TRANSITIONS.BOUNCE,
                            position: toast.POSITION.BOTTOM_RIGHT,
                        });
                    }
                    this.startStatusPolling(videoId);
                })
                .catch(error => {
                    const status = error?.response?.status;
                    if (status === 409) {
                        toast.warning("ویدیو در حال پردازش است.", {
                            theme: "colored",
                            hideProgressBar: false,
                            rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                            bodyClassName: "font-YekanBakh",
                            toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                            transition: toast.TRANSITIONS.BOUNCE,
                            position: toast.POSITION.BOTTOM_RIGHT,
                        });
                        this.uploadStatus.video = 'processing';
                        this.processingStatus.video = 'processing';
                        this.startStatusPolling(videoId);
                        return;
                    }
                    this.uploadStatus.video = 'processing-error';
                    this.processingStatus.video = 'failed';
                    console.error("Processing failed:", error);
                    toast.error(error?.response?.data?.message || 'شروع پردازش ناموفق بود', {
                        theme: "colored",
                        hideProgressBar: false,
                        rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                        bodyClassName: "font-YekanBakh",
                        toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                        transition: toast.TRANSITIONS.BOUNCE,
                        position: toast.POSITION.BOTTOM_RIGHT,
                    });
                });
        },

        async getWorkerCredentials() {
            // Prefer backend Sanctum status API; keep method for compatibility
            return;
        },

        startStatusPolling(videoId) {
            if (!videoId) return;
            if (this.statusTimer) clearInterval(this.statusTimer);

            const applyStatus = (status, progress) => {
                if (typeof progress === 'number') {
                    this.processingProgress = progress;
                }
                // queued + progress means FFmpeg is already running
                if (status === 'queued' && typeof progress === 'number' && progress > 0) {
                    status = 'processing';
                }
                if (status === 'processed') {
                    this.processingStatus.video = 'processed';
                    this.uploadStatus.video = 'processed';
                    clearInterval(this.statusTimer);
                    this.statusTimer = null;
                } else if (status === 'failed') {
                    this.processingStatus.video = 'failed';
                    this.uploadStatus.video = 'processing-error';
                    clearInterval(this.statusTimer);
                    this.statusTimer = null;
                } else if (status === 'queued') {
                    this.processingStatus.video = 'queued';
                    this.uploadStatus.video = 'queued';
                } else {
                    this.processingStatus.video = 'processing';
                    this.uploadStatus.video = 'processing';
                }
            };

            const pollOnce = async () => {
                try {
                    const res = await axiosInstance.get(`admin/video/${videoId}/status`, { timeout: 10000 });
                    applyStatus(res.data?.status, res.data?.progress);
                } catch (e) {
                    // keep trying
                }
            };

            // Immediate refresh, then every 3s so UI tracks live encode progress.
            pollOnce();
            this.statusTimer = setInterval(pollOnce, 3000);
        },

        getFileExtension(url) {
            if (!url) return '';
            const parts = url.split('.');
            return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
        },

        reprocessVideo() {
            if (this.processingMode === 'local') {
                this.startLocalProcessing();
            } else if (this.video_id) {
                this.startProcessing(this.video_id);
            }
        },

        removeVideo() {
            // Clear the currently selected video file (local file selection)
            this.video = null;
            this.uploadStatus.video = 'idle';
            this.processingStatus.video = 'idle';
            this.localProcessTaskStatus = 'idle';
            this.localProcessPhase = '';
            this.videoPreview = { name: '', duration: '', size: '', thumbnail: '', url: '' };
            if (this.statusTimer) {
                clearInterval(this.statusTimer);
                this.statusTimer = null;
            }
            if (this.$refs.video) this.$refs.video.value = null;
        },

        async removeFile(fileType) {
            try {
                await axiosInstance.post(`admin/course/${this.courseSlug}/episode/removeFile`, {
                    episode_id: this.episode.id,
                    file_type: fileType
                });

                toast.success(`${fileType === 'video' ? 'ویدیو' : 'فایل پیوست'} جلسه با موفقیت حذف شد`, {
                    theme: "colored",
                    hideProgressBar: false,
                    rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                    bodyClassName: "font-YekanBakh",
                    toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                    transition: toast.TRANSITIONS.BOUNCE,
                    position: toast.POSITION.BOTTOM_RIGHT,
                });

                switch (fileType) {
                    case 'video':
                        this.oldVideo = "";
                        this.uploadStatus.video = 'idle';
                        this.processingStatus.video = 'idle';
                        this.video = null;
                        this.video_id = null;
                        if (this.$refs.video) this.$refs.video.value = null;
                        this.videoPreview = { name: '', duration: '', size: '', thumbnail: '' };
                        if (this.statusTimer) {
                            clearInterval(this.statusTimer);
                            this.statusTimer = null;
                        }
                        break;
                    case 'attached_file':
                        this.oldAttachedFile = "";
                        this.uploadStatus.attached_file = 'idle';
                        this.attached_file = null;
                        if (this.$refs.attached_file) this.$refs.attached_file.value = null;
                        this.attachPreview = { name: '', size: '', ext: '' };
                        break;
                }
            } catch (error) {
                console.error(`Error removing ${fileType}:`, error);
                toast.error(`خطا در حذف ${fileType === 'video' ? 'ویدیو' : 'فایل پیوست'} جلسه`, {
                    theme: "colored",
                    hideProgressBar: false,
                    rtl: localStorage.getItem("direction") == "rtl" ? true : false,
                    bodyClassName: "font-YekanBakh",
                    toastClassName: "rounded-xl text-sm font-semibold mb-4 mx-3 md:mx-0",
                    transition: toast.TRANSITIONS.BOUNCE,
                    position: toast.POSITION.BOTTOM_RIGHT,
                });
            }
        },

        validateFile(file, type) {
            const rules = this.fileValidationRules[type];
            if (!this.errors) this.errors = {};
            if (rules.required && !file) {
                this.errors[type] = [`فیلد ${rules.label} الزامی است.`];
                return false;
            }

            if (!file) {
                this.errors[type] = null;
                return true;
            }

            const ext = (file?.name?.split(".").pop() || '').toLowerCase();
            const extWithDot = ext ? `.${ext}` : '';

            const isValidExt = rules.extensions.includes(ext) || rules.extensions.includes(extWithDot);
            const isValidType = file.type && rules.types.includes(file.type);

            if (!isValidExt && !isValidType) {
                this.errors[type] = ['فرمت فایل مجاز نیست'];
                return false;
            }

            if (file.size > rules.maxSize) {
                this.errors[type] = [
                    `حجم ${rules.label} نباید بیشتر از ${this.formatFileSize(rules.maxSize, 0, 'fa')} باشد`
                ];
                return false;
            }

            this.errors[type] = null;
            return true;
        },

        async startLocalProcessing() {
            if (!this.episode?.id) return;
            if (!this.video && !this.video_id) {
                this.showToast('ابتدا فایل ویدیو را انتخاب کنید.', true);
                return;
            }

            this.localProcessingLoading = true;
            try {
                let res;
                const rawBody = buildProcessRequestBody(this.processOptions, this.watermarkFile);
                let payload;
                let reqConfig = {};

                const filename = this.video?.name || this.oldVideo?.name || this.episode?.video?.title || '';
                const mime = this.video?.type || 'video/mp4';
                const size = String(this.video?.size || this.oldVideo?.size || 0);
                const duration = String(this.videoDurationSeconds || 0);
                const storageDisk = this.processOptions?.storage_disk || this.storageDisk || 'static';

                if (rawBody instanceof FormData) {
                    payload = rawBody;
                    payload.append('course_id', this.course.id);
                    payload.append('episode_id', this.episode.id);
                    payload.append('filename', filename);
                    payload.append('mime', mime);
                    payload.append('size', size);
                    payload.append('duration', duration);
                    payload.append('storage_disk', storageDisk);
                    reqConfig = {
                        headers: { 'Content-Type': 'multipart/form-data' },
                    };
                } else {
                    payload = {
                        ...rawBody,
                        course_id: this.course.id,
                        episode_id: this.episode.id,
                        filename,
                        mime,
                        size,
                        duration,
                        storage_disk: storageDisk,
                    };
                }

                if (this.video && (!this.video_id || this.uploadStatus.video === 'local-pending' || this.uploadStatus.video === 'pending')) {
                    res = await axiosInstance.post('admin/video/local-process/init', payload, reqConfig);
                } else if (this.video_id) {
                    res = await axiosInstance.post(`admin/video/local-process/${this.video_id}`, payload, reqConfig);
                }

                if (!res?.data) throw new Error('پاسخی از سرور دریافت نشد.');

                const data = res.data;
                this.video_id = data.video_id;
                this.localProcessTaskUuid = data.task_id;
                this.localProcessDeepLink = data.deep_link;
                if (data.app_download_url) {
                    this.localProcessDownloadUrl = data.app_download_url;
                }

                this.uploadStatus.video = 'local-processing';
                this.processingStatus.video = 'processing';
                this.localProcessTaskStatus = data.task_status || 'pending';
                this.localProcessPhase = data.phase || 'raw_uploading';

                if (this.localProcessDeepLink) {
                    this.launchLocalApp(this.localProcessDeepLink);
                    this.showToast('نرم‌افزار پردازش محلی فراخوانی شد؛ در صورت نیاز همان فایل را در پنجره نرم‌افزار تایید کنید.');
                }

                this.showUploadProgressModal = true;
                this.startLocalStatusPolling(this.video_id);

            } catch (error) {
                console.error('Failed to start local processing:', error);
                this.showToast(error?.response?.data?.message || 'خطا در شروع پردازش محلی', true);
                this.uploadStatus.video = 'error';
            } finally {
                this.localProcessingLoading = false;
            }
        },

        launchLocalApp(url) {
            if (!url) return;
            this.isLaunchingApp = true;
            try {
                const iframe = document.createElement('iframe');
                iframe.style.display = 'none';
                iframe.src = url;
                document.body.appendChild(iframe);
                setTimeout(() => {
                    try {
                        if (iframe.parentNode) {
                            iframe.parentNode.removeChild(iframe);
                        }
                    } catch (e) {}
                    this.isLaunchingApp = false;
                }, 3000);
            } catch (e) {
                this.isLaunchingApp = false;
                window.location.href = url;
            }
        },

        reopenLocalApp() {
            if (this.localProcessDeepLink) {
                this.launchLocalApp(this.localProcessDeepLink);
            }
        },

        async cancelLocalProcessing() {
            if (!this.video_id) return;
            this.cancellingProcess = true;
            try {
                await axiosInstance.post(`admin/video/local-process/${this.video_id}/cancel`);
                this.uploadStatus.video = 'local-pending';
                this.processingStatus.video = 'idle';
                this.localProcessTaskStatus = 'cancelled';
                this.processingProgress = null;
                if (this.statusTimer) {
                    clearInterval(this.statusTimer);
                    this.statusTimer = null;
                }
                this.showToast('پردازش محلی لغو شد.');
            } catch (e) {
                this.showToast(e?.response?.data?.message || 'لغو پردازش ناموفق بود', true);
            } finally {
                this.cancellingProcess = false;
            }
        },

        startLocalStatusPolling(videoId) {
            if (!videoId) return;
            if (this.statusTimer) clearInterval(this.statusTimer);

            const pollOnce = async () => {
                try {
                    const res = await axiosInstance.get(`admin/video/local-process/${videoId}/status`, { timeout: 10000 });
                    const data = res.data;
                    if (!data) return;

                    if (typeof data.progress === 'number') {
                        this.processingProgress = data.progress;
                    }
                    this.localProcessPhase = data.phase;
                    this.localProcessTaskStatus = data.task_status;

                    if (data.task_status === 'completed' || data.status === 'processed') {
                        this.uploadStatus.video = 'processed';
                        this.processingStatus.video = 'processed';
                        this.localProcessTaskStatus = 'completed';
                        clearInterval(this.statusTimer);
                        this.statusTimer = null;
                        this.showToast('پردازش و آپلود محلی با موفقیت به پایان رسید!');
                    } else if (data.task_status === 'failed' || data.task_status === 'expired') {
                        this.uploadStatus.video = 'processing-error';
                        this.processingStatus.video = 'failed';
                        this.localProcessTaskStatus = 'failed';
                        clearInterval(this.statusTimer);
                        this.statusTimer = null;
                        this.showToast(data.error_message || 'پردازش محلی با خطا متوقف شد.', true);
                    } else if (data.task_status === 'cancelled') {
                        this.uploadStatus.video = 'local-pending';
                        this.processingStatus.video = 'idle';
                        this.localProcessTaskStatus = 'cancelled';
                        clearInterval(this.statusTimer);
                        this.statusTimer = null;
                    } else {
                        this.uploadStatus.video = 'local-processing';
                        this.processingStatus.video = 'processing';
                    }
                } catch (e) {
                    // keep trying
                }
            };

            pollOnce();
            this.statusTimer = setInterval(pollOnce, 3000);
        },

        handleBeforeUnload(e) {
            if (this.isLaunchingApp) return;
            const isBusy = (this.video && ['uploading', 'queued', 'processing', 'local-processing'].includes(this.uploadStatus.video)) || this.attachmentUploading;
            if (isBusy && !this.allowLeave) {
                e.preventDefault();
                e.returnValue = '';
                return '';
            }
        },

        confirmLeavePage() {
            this.allowLeave = true;
            this.showLeaveConfirmModal = false;
            if (typeof this.pendingLeaveNext === 'function') {
                this.pendingLeaveNext();
                this.pendingLeaveNext = null;
            } else if (this.pendingLeaveTarget) {
                this.$router.push(this.pendingLeaveTarget);
                this.pendingLeaveTarget = null;
            } else {
                this.$router.back();
            }
        },

        cancelLeavePage() {
            this.showLeaveConfirmModal = false;
            this.pendingLeaveNext = null;
            this.pendingLeaveTarget = null;
        }
    },
    beforeRouteLeave(to, from, next) {
        if (this.isLaunchingApp) {
            next(false);
            return;
        }
        if (this.allowLeave) {
            next();
            return;
        }
        const isBusy = (this.video && ['uploading', 'queued', 'processing', 'local-processing'].includes(this.uploadStatus.video)) || this.attachmentUploading;
        if (isBusy) {
            this.pendingLeaveNext = next;
            this.pendingLeaveTarget = to;
            this.showLeaveConfirmModal = true;
            next(false);
            return;
        }
        next();
    },
    mounted() {
        document.title = "ویرایش جلسه";
        window.addEventListener('beforeunload', this.handleBeforeUnload);
        this.loadVideoSettings();
        this.initFromSlug();
    },
    beforeUnmount() {
        window.removeEventListener('beforeunload', this.handleBeforeUnload);
        if (this.statusTimer) {
            clearInterval(this.statusTimer);
            this.statusTimer = null;
        }
    }
};
</script>
<style>
.form-input {
    display: block;
    width: 100%;
    padding: 0.625rem 0.75rem;
    font-size: 0.875rem;
    border-radius: 0.75rem;
    outline: none;
    background: #f3f4f6;
    color: #111827;
    border: 1px solid transparent;
}
.form-input:focus { box-shadow: 0 0 0 2px #facc15; }
.dark .form-input { background: #374151; color: #fff; }
.field-label {
    display: block;
    font-size: 0.75rem;
    font-weight: 500;
    color: #6b7280;
    margin-bottom: 0.375rem;
}
.dark .field-label { color: #9ca3af; }
@media (min-width: 1024px) {
    .admin-form-layout { grid-template-columns: 14rem minmax(0, 1fr); }
}
</style>
