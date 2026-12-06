<script setup>
import { useAuthStore } from "@/stores/auth";
definePageMeta({
    name: "admin-settlement-settings",
    middleware: ["auth"],
});
</script>

<template>
    <AdminMasterPage>
        <template #breadcrumb-actions>
            <button
                type="button"
                class="shrink-0 h-9 rounded-xl bg-white px-3.5 text-xs font-semibold text-gray-700 ring-1 ring-gray-200/80 hover:bg-zinc-50 disabled:opacity-50 dark:bg-gray-900 dark:text-gray-200 dark:ring-gray-700 cursor-pointer"
                :disabled="saving || loading"
                @click="resetForm"
            >
                بازنشانی
            </button>
            <button
                type="button"
                class="shrink-0 h-9 rounded-xl bg-amber-400 px-4 text-xs font-bold text-gray-900 hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                :disabled="saving || loading || !canSave"
                @click="save"
            >
                {{ saving ? "در حال ذخیره..." : "ذخیره تنظیمات" }}
            </button>
        </template>

        <div class="relative mx-auto max-w-5xl min-h-[420px] space-y-5 pb-8">
            <LoadingComponent v-if="loading" />

            <div
                v-if="error"
                class="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300"
            >
                {{ error }}
            </div>
            <div
                v-if="success"
                class="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300"
            >
                {{ success }}
            </div>

            <template v-if="!loading">
                <!-- Header Banner (Matches video-settings.vue) -->
                <section class="rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-5 shadow-sm">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <span class="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 mb-2">
                                فقط مدیرکل
                            </span>
                            <h2 class="text-base font-bold text-gray-900 dark:text-white">تقسیم درآمد و تسویه</h2>
                            <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                مشخص کنید از مبلغ نهایی فروش (بعد از تخفیف) چند درصد سهم مدرس و چند درصد سهم سایت است.
                            </p>
                        </div>

                        <div class="flex items-center gap-2">
                            <div class="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2 text-center min-w-[4.75rem]">
                                <span class="block text-[10px] font-medium text-gray-400">سهم مدرس</span>
                                <span class="mt-0.5 block text-xs font-bold font-anjoman text-gray-900 dark:text-white" dir="ltr">{{ form.teacher_percent }}%</span>
                            </div>
                            <div class="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2 text-center min-w-[4.75rem]">
                                <span class="block text-[10px] font-medium text-gray-400">سهم سایت</span>
                                <span class="mt-0.5 block text-xs font-bold font-anjoman text-gray-900 dark:text-white" dir="ltr">{{ form.site_percent }}%</span>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- 2-Column Layout -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <!-- Controls -->
                    <section class="lg:col-span-7 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-5 shadow-sm space-y-5">
                        <div class="flex items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-gray-800">
                            <div>
                                <h3 class="text-sm font-bold text-gray-900 dark:text-white">تنظیم درصد سهم</h3>
                                <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                                    با تغییر هر مقدار، طرف مقابل به‌صورت خودکار تکمیل می‌شود
                                </p>
                            </div>
                            <span class="rounded-lg bg-gray-100 dark:bg-gray-800 px-2.5 py-1 text-[11px] font-medium text-gray-600 dark:text-gray-300 font-anjoman" dir="ltr">
                                {{ form.teacher_percent }}% + {{ form.site_percent }}% = 100%
                            </span>
                        </div>

                        <!-- Slim, Refined Split Slider -->
                        <div class="space-y-2">
                            <div class="relative h-6 flex items-center select-none" dir="ltr">
                                <!-- Slim Track -->
                                <div class="w-full h-2 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 flex">
                                    <div
                                        class="h-full bg-amber-400 transition-[width] duration-75"
                                        :style="{ width: form.teacher_percent + '%' }"
                                    ></div>
                                    <div
                                        class="h-full bg-gray-400/60 dark:bg-gray-600 transition-[width] duration-75"
                                        :style="{ width: form.site_percent + '%' }"
                                    ></div>
                                </div>

                                <!-- Refined Small Thumb -->
                                <div
                                    class="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white dark:bg-gray-900 ring-2 ring-amber-400 shadow-sm transition-[left] duration-75"
                                    :style="{ left: form.teacher_percent + '%' }"
                                ></div>

                                <!-- Native Range Overlay -->
                                <input
                                    v-model.number="form.teacher_percent"
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="1"
                                    aria-label="تنظیم درصد سهم مدرس"
                                    class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                    @input="onTeacherInput"
                                />
                            </div>

                            <!-- Subtle Ruler -->
                            <div class="flex items-center justify-between text-[10px] font-medium text-gray-400 px-0.5" dir="ltr">
                                <button type="button" @click="applyPreset(100)" class="hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer">0%</button>
                                <button type="button" @click="applyPreset(75)" class="hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer">25%</button>
                                <button type="button" @click="applyPreset(50)" class="hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer">50%</button>
                                <button type="button" @click="applyPreset(25)" class="hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer">75%</button>
                                <button type="button" @click="applyPreset(0)" class="hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer">100%</button>
                            </div>
                        </div>

                        <!-- Numeric Inputs -->
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div class="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5 space-y-2.5">
                                <div class="flex items-center justify-between">
                                    <div class="flex items-center gap-2">
                                        <span class="w-2 h-2 rounded-full bg-amber-400"></span>
                                        <span class="text-xs font-semibold text-gray-800 dark:text-gray-200">سهم مدرس / کاربر</span>
                                    </div>
                                    <span class="text-[10px] text-gray-400">واریزی</span>
                                </div>
                                <div class="flex items-center gap-1.5" dir="ltr">
                                    <button
                                        type="button"
                                        @click="stepTeacher(-1)"
                                        class="w-8 h-8 rounded-lg bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
                                    >
                                        −
                                    </button>
                                    <div class="relative flex-1">
                                        <input
                                            v-model.number="form.teacher_percent"
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="1"
                                            class="w-full h-8 px-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700 text-center font-anjoman text-xs font-semibold text-gray-900 dark:text-white focus:outline-none focus:border-amber-400"
                                            @input="onTeacherInput"
                                        />
                                        <span class="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] text-gray-400">%</span>
                                    </div>
                                    <button
                                        type="button"
                                        @click="stepTeacher(1)"
                                        class="w-8 h-8 rounded-lg bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>

                            <div class="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5 space-y-2.5">
                                <div class="flex items-center justify-between">
                                    <div class="flex items-center gap-2">
                                        <span class="w-2 h-2 rounded-full bg-gray-500"></span>
                                        <span class="text-xs font-semibold text-gray-800 dark:text-gray-200">سهم سایت</span>
                                    </div>
                                    <span class="text-[10px] text-gray-400">کسر پلتفرم</span>
                                </div>
                                <div class="flex items-center gap-1.5" dir="ltr">
                                    <button
                                        type="button"
                                        @click="stepSite(-1)"
                                        class="w-8 h-8 rounded-lg bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
                                    >
                                        −
                                    </button>
                                    <div class="relative flex-1">
                                        <input
                                            v-model.number="form.site_percent"
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="1"
                                            class="w-full h-8 px-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700 text-center font-anjoman text-xs font-semibold text-gray-900 dark:text-white focus:outline-none focus:border-amber-400"
                                            @input="onSiteInput"
                                        />
                                        <span class="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] text-gray-400">%</span>
                                    </div>
                                    <button
                                        type="button"
                                        @click="stepSite(1)"
                                        class="w-8 h-8 rounded-lg bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- Presets -->
                        <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                            <div class="flex flex-wrap items-center gap-1.5">
                                <span class="text-[11px] font-medium text-gray-400 ml-1">میانبرها:</span>
                                <button
                                    v-for="q in presets"
                                    :key="q.site"
                                    type="button"
                                    class="h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer"
                                    :class="form.site_percent === q.site
                                        ? 'bg-amber-400 text-gray-900'
                                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'"
                                    @click="applyPreset(q.site)"
                                >
                                    {{ q.label }}
                                </button>
                            </div>

                            <button
                                type="button"
                                class="h-8 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-xs font-bold text-gray-900 disabled:opacity-50 transition-all cursor-pointer ms-auto"
                                :disabled="saving || loading || !canSave"
                                @click="save"
                            >
                                {{ saving ? "در حال ذخیره..." : "ذخیره تغییرات" }}
                            </button>
                        </div>
                    </section>

                    <!-- Clean, Slim Donut Preview -->
                    <section class="lg:col-span-5 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-5 shadow-sm space-y-4">
                        <div class="flex items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-gray-800">
                            <div>
                                <p class="text-[10px] font-semibold text-amber-600 dark:text-amber-400">پیش‌نمایش زنده</p>
                                <h3 class="text-sm font-bold text-gray-900 dark:text-white mt-0.5">نمونه محاسبه فروش</h3>
                            </div>
                            <div class="inline-flex items-center rounded-lg bg-gray-100 dark:bg-gray-800 p-0.5">
                                <button
                                    v-for="amt in sampleAmounts"
                                    :key="amt.value"
                                    type="button"
                                    @click="setSampleGross(amt.value)"
                                    class="px-2 py-1 rounded-md text-[10px] font-semibold transition-all cursor-pointer"
                                    :class="sampleGross === amt.value
                                        ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                                        : 'text-gray-500 dark:text-gray-400'"
                                >
                                    {{ amt.label }}
                                </button>
                            </div>
                        </div>

                        <!-- Slim Donut Chart -->
                        <div class="flex items-center justify-center gap-5 py-2">
                            <div class="relative w-28 h-28 shrink-0">
                                <svg class="w-full h-full -rotate-90" viewBox="0 0 120 120">
                                    <circle
                                        cx="60"
                                        cy="60"
                                        r="46"
                                        fill="none"
                                        class="stroke-gray-100 dark:stroke-gray-800"
                                        stroke-width="9"
                                    />
                                    <circle
                                        v-if="form.teacher_percent > 0"
                                        cx="60"
                                        cy="60"
                                        r="46"
                                        fill="none"
                                        stroke="#fbbf24"
                                        stroke-width="9"
                                        :stroke-linecap="form.teacher_percent === 100 ? 'butt' : 'round'"
                                        :stroke-dasharray="`${teacherArc} ${donutCircumference}`"
                                        stroke-dashoffset="0"
                                        class="transition-all duration-300"
                                    />
                                    <circle
                                        v-if="form.site_percent > 0"
                                        cx="60"
                                        cy="60"
                                        r="46"
                                        fill="none"
                                        class="stroke-gray-400 dark:stroke-gray-600 transition-all duration-300"
                                        stroke-width="9"
                                        :stroke-linecap="form.site_percent === 100 ? 'butt' : 'round'"
                                        :stroke-dasharray="`${siteArc} ${donutCircumference}`"
                                        :stroke-dashoffset="-teacherArc"
                                    />
                                </svg>
                                <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
                                    <span class="text-[10px] text-gray-400">واریز</span>
                                    <span class="text-sm font-bold font-anjoman text-gray-900 dark:text-white" dir="ltr">
                                        {{ form.teacher_percent }}%
                                    </span>
                                </div>
                            </div>

                            <div class="space-y-2 text-xs min-w-[7.5rem]">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                                        <span class="w-2 h-2 rounded-full bg-amber-400"></span>
                                        مدرس
                                    </span>
                                    <span class="font-semibold font-anjoman text-gray-900 dark:text-white" dir="ltr">{{ form.teacher_percent }}%</span>
                                </div>
                                <div class="flex items-center justify-between gap-2">
                                    <span class="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                                        <span class="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-600"></span>
                                        سایت
                                    </span>
                                    <span class="font-semibold font-anjoman text-gray-900 dark:text-white" dir="ltr">{{ form.site_percent }}%</span>
                                </div>
                            </div>
                        </div>

                        <!-- Clean Breakdown -->
                        <div class="space-y-2 text-xs">
                            <div class="flex items-center justify-between rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2">
                                <span class="text-gray-500 dark:text-gray-400">مبلغ فروش نمونه</span>
                                <span class="font-semibold font-anjoman text-gray-900 dark:text-white">
                                    {{ formatCurrency(sample.gross_amount) }}
                                    <span class="text-[10px] font-normal text-gray-400">تومان</span>
                                </span>
                            </div>

                            <div class="flex items-center justify-between rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2">
                                <span class="text-gray-500 dark:text-gray-400">کسر سایت ({{ form.site_percent }}٪)</span>
                                <span class="font-semibold font-anjoman text-gray-700 dark:text-gray-300">
                                    −{{ formatCurrency(sample.platform_amount) }}
                                    <span class="text-[10px] font-normal text-gray-400">تومان</span>
                                </span>
                            </div>

                            <div class="flex items-center justify-between rounded-xl border border-amber-200/80 dark:border-amber-700/40 bg-amber-400/10 px-3 py-2.5">
                                <span class="font-semibold text-gray-800 dark:text-amber-200">واریز مدرس ({{ form.teacher_percent }}٪)</span>
                                <span class="font-bold font-anjoman text-gray-900 dark:text-amber-300">
                                    {{ formatCurrency(sample.teacher_amount) }}
                                    <span class="text-[10px] font-normal text-gray-500 dark:text-amber-200/70">تومان</span>
                                </span>
                            </div>
                        </div>
                    </section>
                </div>
            </template>
        </div>
    </AdminMasterPage>
</template>

<script>
import AdminMasterPage from "@/views/page/admin/layouts/AdminMasterPage.vue";
import LoadingComponent from "@/views/components/LoadingComponent.vue";
import axiosInstance from "@/store/axiosInstance";
import { isSuperUser } from "@/utils/acl";
import { useAuthStore } from "@/stores/auth";

const DONUT_CIRCUMFERENCE = 2 * Math.PI * 46;

export default {
    name: "AdminSettlementSettings",
    components: { AdminMasterPage, LoadingComponent },
    data() {
        return {
            loading: true,
            saving: false,
            error: "",
            success: "",
            form: { site_percent: 0, teacher_percent: 100 },
            saved: { site_percent: 0, teacher_percent: 100 },
            explain: null,
            sampleGross: 1000000,
            sample: { gross_amount: 1000000, platform_amount: 0, teacher_amount: 1000000 },
            sampleAmounts: [
                { value: 500000, label: "۵۰۰ هزار" },
                { value: 1000000, label: "۱ میلیون" },
                { value: 5000000, label: "۵ میلیون" },
            ],
            presets: [
                { site: 0, label: "۰ / ۱۰۰" },
                { site: 10, label: "۱۰ / ۹۰" },
                { site: 20, label: "۲۰ / ۸۰" },
                { site: 30, label: "۳۰ / ۷۰" },
                { site: 50, label: "۵۰ / ۵۰" },
            ],
        };
    },
    computed: {
        authStore() {
            return useAuthStore();
        },
        currentUser() {
            return this.authStore?.status?.userInfo || null;
        },
        donutCircumference() {
            return DONUT_CIRCUMFERENCE;
        },
        teacherArc() {
            return (this.clamp(this.form.teacher_percent) / 100) * DONUT_CIRCUMFERENCE;
        },
        siteArc() {
            return DONUT_CIRCUMFERENCE - this.teacherArc;
        },
        canSave() {
            return (
                isSuperUser(this.currentUser) &&
                (Number(this.form.site_percent) !== Number(this.saved.site_percent) ||
                    Number(this.form.teacher_percent) !== Number(this.saved.teacher_percent))
            );
        },
    },
    created() {
        if (!isSuperUser(this.currentUser)) {
            this.$router.replace({ name: "admin-forbidden", query: { from: this.$route.fullPath } });
            return;
        }
        this.fetchSettings();
    },
    methods: {
        formatCurrency(value) {
            return Number(value || 0).toLocaleString("fa-IR");
        },
        clamp(value) {
            const n = Number(value);
            if (!Number.isFinite(n)) return 0;
            return Math.max(0, Math.min(100, Math.round(n)));
        },
        stepTeacher(delta) {
            this.form.teacher_percent = this.clamp(Number(this.form.teacher_percent) + delta);
            this.onTeacherInput();
        },
        stepSite(delta) {
            this.form.site_percent = this.clamp(Number(this.form.site_percent) + delta);
            this.onSiteInput();
        },
        onSiteInput() {
            this.form.site_percent = this.clamp(this.form.site_percent);
            this.form.teacher_percent = this.clamp(100 - this.form.site_percent);
            this.refreshSample();
        },
        onTeacherInput() {
            this.form.teacher_percent = this.clamp(this.form.teacher_percent);
            this.form.site_percent = this.clamp(100 - this.form.teacher_percent);
            this.refreshSample();
        },
        applyPreset(site) {
            this.form.site_percent = site;
            this.form.teacher_percent = 100 - site;
            this.refreshSample();
        },
        setSampleGross(val) {
            this.sampleGross = val;
            this.refreshSample();
        },
        refreshSample() {
            const gross = this.sampleGross;
            const teacher = Math.round((gross * Number(this.form.teacher_percent)) / 100);
            this.sample = {
                gross_amount: gross,
                teacher_amount: teacher,
                platform_amount: gross - teacher,
            };
        },
        resetForm() {
            this.form = { ...this.saved };
            this.refreshSample();
            this.error = "";
            this.success = "";
        },
        async fetchSettings() {
            this.loading = true;
            this.error = "";
            try {
                const response = await axiosInstance.get("/admin/settlements/settings");
                const settings = response?.data?.settings || {};
                this.form = {
                    site_percent: Number(settings.site_percent ?? 0),
                    teacher_percent: Number(settings.teacher_percent ?? 100),
                };
                this.saved = { ...this.form };
                this.explain = response?.data?.explain || null;
                this.refreshSample();
            } catch (error) {
                this.error = error?.response?.data?.message || "دریافت تنظیمات تسویه انجام نشد.";
            } finally {
                this.loading = false;
            }
        },
        async save() {
            this.saving = true;
            this.error = "";
            this.success = "";
            try {
                const response = await axiosInstance.post("/admin/settlements/settings", {
                    site_percent: this.form.site_percent,
                    teacher_percent: this.form.teacher_percent,
                });
                const settings = response?.data?.settings || this.form;
                this.form = {
                    site_percent: Number(settings.site_percent ?? 0),
                    teacher_percent: Number(settings.teacher_percent ?? 100),
                };
                this.saved = { ...this.form };
                this.explain = response?.data?.explain || this.explain;
                this.refreshSample();
                this.success = response?.data?.message || "تنظیمات ذخیره شد.";
                if (this.$toast) this.$toast.success(this.success);
            } catch (error) {
                this.error = error?.response?.data?.message || "ذخیره تنظیمات انجام نشد.";
            } finally {
                this.saving = false;
            }
        },
    },
};
</script>

<style scoped>
/* Tailwind-only layout */
</style>
