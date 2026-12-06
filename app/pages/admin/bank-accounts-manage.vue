<script setup>
definePageMeta({
    name: "admin-bank-accounts-manage",
    middleware: ["auth"],
});
</script>

<template>
    <AdminMasterPage>
        <template #breadcrumb-actions>
            <button
                v-if="activeTab === 'accounts'"
                v-can="'bank_accounts.create_all'"
                type="button"
                @click="openCreateModal"
                class="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-gray-950 text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                <span>افزودن حساب بانکی</span>
            </button>
        </template>

        <div class="w-full max-w-screen-xl mx-auto px-2 md:px-4 min-w-0 space-y-5 pb-10">
            <!-- Header & Tabs -->
            <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/90 dark:border-gray-800 p-4 sm:p-5 shadow-sm">
                <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div class="flex items-start gap-3">
                        <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-gray-950 flex items-center justify-center shrink-0 shadow-sm">
                            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                                <rect x="2" y="5" width="20" height="14" rx="2.5" />
                                <path d="M2 10h20M6 15h4" stroke-linecap="round" />
                            </svg>
                        </div>
                        <div>
                            <h1 class="text-base md:text-lg font-extrabold text-gray-900 dark:text-white">
                                مدیریت جامع حساب‌های بانکی، شبا و تسویه‌ها
                            </h1>
                            <p class="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                                مشاهده گرافیکی، تایید و ویرایش کارت‌ها، شباها و حساب‌های کاربران و پیگیری درخواست‌های تسویه
                            </p>
                        </div>
                    </div>

                    <!-- Segmented Tabs -->
                    <div class="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-gray-100 dark:bg-gray-800/90 border border-gray-200/80 dark:border-gray-700/80 p-1 self-start lg:self-auto">
                        <button
                            type="button"
                            @click="switchTab('accounts')"
                            class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                            :class="activeTab === 'accounts'
                                ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm ring-1 ring-gray-900/5 dark:ring-white/10'
                                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'"
                        >
                            <svg class="w-4 h-4 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                                <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
                                <path d="M2.5 10h19" stroke-linecap="round" />
                            </svg>
                            <span>حساب‌ها، شبا و کارت‌ها</span>
                            <span
                                class="inline-flex items-center justify-center min-w-[1.35rem] h-5 px-1.5 rounded-full text-[10px] font-extrabold"
                                :class="activeTab === 'accounts'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                                    : 'bg-gray-200/80 text-gray-600 dark:bg-gray-700 dark:text-gray-300'"
                            >
                                {{ formatNumber(stats.total) }}
                            </span>
                        </button>

                        <button
                            v-can="'settlements.view'"
                            type="button"
                            @click="switchTab('settlements')"
                            class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                            :class="activeTab === 'settlements'
                                ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm ring-1 ring-gray-900/5 dark:ring-white/10'
                                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'"
                        >
                            <svg class="w-4 h-4 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
                            </svg>
                            <span>درخواست‌های تسویه و اصلاح حساب</span>
                        </button>
                    </div>
                </div>
            </div>

            <!-- TAB 1: All User Bank Accounts -->
            <template v-if="activeTab === 'accounts'">
                <!-- Stats -->
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <AdminReportStatCard title="کل حساب‌های ثبت‌شده" :value="formatNumber(stats.total)" accent="amber">
                        <template #icon>
                            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none">
                                <rect x="2" y="5" width="20" height="14" rx="2.5" stroke="currentColor" stroke-width="1.6" />
                                <path d="M2 10H22" stroke="currentColor" stroke-width="1.6" />
                            </svg>
                        </template>
                    </AdminReportStatCard>
                    <AdminReportStatCard title="شماره شبا (IR)" :value="formatNumber(stats.sheba_count)" accent="blue">
                        <template #icon>
                            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none">
                                <path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                            </svg>
                        </template>
                    </AdminReportStatCard>
                    <AdminReportStatCard title="کارت‌های بانکی" :value="formatNumber(stats.card_count)" accent="purple">
                        <template #icon>
                            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none">
                                <rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" stroke-width="1.6" />
                                <path d="M7 14h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                            </svg>
                        </template>
                    </AdminReportStatCard>
                    <AdminReportStatCard
                        title="تایید شده / در انتظار"
                        :value="`${formatNumber(stats.verified_count)} / ${formatNumber(stats.unverified_count)}`"
                        accent="emerald"
                    >
                        <template #icon>
                            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none">
                                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
                            </svg>
                        </template>
                    </AdminReportStatCard>
                </div>

                <!-- Filters & View Switcher -->
                <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/90 dark:border-gray-800 p-4 shadow-sm space-y-3">
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                        <!-- Search -->
                        <div class="sm:col-span-2 lg:col-span-5">
                            <label class="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                                جستجو
                            </label>
                            <div class="relative">
                                <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-400 dark:text-gray-500">
                                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <circle cx="11" cy="11" r="7" />
                                        <path d="M20 20l-3.5-3.5" stroke-linecap="round" />
                                    </svg>
                                </span>
                                <input
                                    v-model="searchKey"
                                    type="text"
                                    class="w-full h-10 pr-9 pl-9 rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:bg-white dark:focus:bg-gray-900 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none transition-all"
                                    placeholder="نام کاربر، موبایل، شماره شبا/کارت یا صاحب حساب..."
                                    @input="debouncedFetchAccounts"
                                />
                                <button
                                    v-if="searchKey"
                                    type="button"
                                    @click="searchKey = ''; applyFilters()"
                                    class="absolute inset-y-0 left-2.5 flex items-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer"
                                    title="پاک کردن جستجو"
                                >
                                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <!-- Kind Filter -->
                        <div class="lg:col-span-2">
                            <label class="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                                نوع حساب
                            </label>
                            <div class="relative">
                                <select
                                    v-model="filterKind"
                                    @change="applyFilters"
                                    class="w-full h-10 px-3 pl-8 rounded-xl appearance-none bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-800 dark:text-gray-100 focus:bg-white dark:focus:bg-gray-900 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none transition-all cursor-pointer"
                                >
                                    <option v-for="opt in kindOptions" :key="opt.value" :value="opt.value">
                                        {{ opt.label }}
                                    </option>
                                </select>
                                <span class="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-gray-400">
                                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                                    </svg>
                                </span>
                            </div>
                        </div>

                        <!-- Bank Filter -->
                        <div class="lg:col-span-2">
                            <label class="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                                بانک
                            </label>
                            <div class="relative">
                                <select
                                    v-model="filterBank"
                                    @change="applyFilters"
                                    class="w-full h-10 px-3 pl-8 rounded-xl appearance-none bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-800 dark:text-gray-100 focus:bg-white dark:focus:bg-gray-900 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none transition-all cursor-pointer"
                                >
                                    <option v-for="opt in bankFilterOptions" :key="opt.value" :value="opt.value">
                                        {{ opt.label }}
                                    </option>
                                </select>
                                <span class="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-gray-400">
                                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                                    </svg>
                                </span>
                            </div>
                        </div>

                        <!-- Status Filter -->
                        <div class="lg:col-span-2">
                            <label class="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                                وضعیت تایید
                            </label>
                            <div class="relative">
                                <select
                                    v-model="filterVerified"
                                    @change="applyFilters"
                                    class="w-full h-10 px-3 pl-8 rounded-xl appearance-none bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-800 dark:text-gray-100 focus:bg-white dark:focus:bg-gray-900 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none transition-all cursor-pointer"
                                >
                                    <option v-for="opt in verifiedOptions" :key="opt.value" :value="opt.value">
                                        {{ opt.label }}
                                    </option>
                                </select>
                                <span class="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-gray-400">
                                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                                    </svg>
                                </span>
                            </div>
                        </div>

                        <!-- View Mode Switcher -->
                        <div class="lg:col-span-1 flex items-center justify-end">
                            <div class="inline-flex h-10 items-center rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 p-1">
                                <button
                                    type="button"
                                    @click="viewMode = 'cards'"
                                    class="inline-flex items-center justify-center w-8 h-8 rounded-lg transition-all cursor-pointer"
                                    :class="viewMode === 'cards'
                                        ? 'bg-white dark:bg-gray-900 text-amber-600 dark:text-amber-400 shadow-sm'
                                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'"
                                    title="نمای کارتی گرافیکی"
                                >
                                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <rect x="3" y="3" width="7" height="7" rx="1.5" />
                                        <rect x="14" y="3" width="7" height="7" rx="1.5" />
                                        <rect x="3" y="14" width="7" height="7" rx="1.5" />
                                        <rect x="14" y="14" width="7" height="7" rx="1.5" />
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    @click="viewMode = 'table'"
                                    class="inline-flex items-center justify-center w-8 h-8 rounded-lg transition-all cursor-pointer"
                                    :class="viewMode === 'table'
                                        ? 'bg-white dark:bg-gray-900 text-amber-600 dark:text-amber-400 shadow-sm'
                                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'"
                                    title="نمای جدولی"
                                >
                                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Active Filter Chips -->
                    <div v-if="hasActiveFilters" class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                        <div class="flex flex-wrap items-center gap-2 text-[11px]">
                            <span class="text-gray-500 dark:text-gray-400 font-medium">فیلترهای فعال:</span>
                            <span
                                v-if="filterUserId"
                                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:border-amber-800 font-semibold"
                            >
                                <span>کاربر #{{ filterUserId }}</span>
                                <button type="button" @click="filterUserId = null; applyFilters()" class="hover:text-rose-600 cursor-pointer">×</button>
                            </span>
                            <span
                                v-if="filterKind"
                                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-200 dark:border-blue-800 font-semibold"
                            >
                                <span>نوع: {{ kindLabel(filterKind) }}</span>
                                <button type="button" @click="filterKind = ''; applyFilters()" class="hover:text-rose-600 cursor-pointer">×</button>
                            </span>
                            <span
                                v-if="filterBank"
                                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-900/30 dark:text-purple-200 dark:border-purple-800 font-semibold"
                            >
                                <span>بانک: {{ bankNameByCode(filterBank) }}</span>
                                <button type="button" @click="filterBank = ''; applyFilters()" class="hover:text-rose-600 cursor-pointer">×</button>
                            </span>
                            <span
                                v-if="filterVerified !== ''"
                                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-800 font-semibold"
                            >
                                <span>وضعیت: {{ filterVerified === '1' ? 'تایید شده' : 'در انتظار تایید' }}</span>
                                <button type="button" @click="filterVerified = ''; applyFilters()" class="hover:text-rose-600 cursor-pointer">×</button>
                            </span>
                        </div>
                        <button
                            type="button"
                            @click="resetFilters"
                            class="text-[11px] font-bold text-rose-600 hover:text-rose-700 dark:text-rose-400 cursor-pointer"
                        >
                            پاک کردن همه فیلترها
                        </button>
                    </div>
                </div>

                <!-- Empty State -->
                <div
                    v-if="!loading && accounts.length === 0"
                    class="bg-white dark:bg-gray-900 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 p-10 text-center space-y-2"
                >
                    <div class="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-400 mx-auto flex items-center justify-center">
                        <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <rect x="2" y="5" width="20" height="14" rx="2.5" />
                            <path d="M2 10h20" />
                        </svg>
                    </div>
                    <p class="text-sm font-bold text-gray-800 dark:text-gray-200">هیچ حساب بانکی با این فیلتر یافت نشد</p>
                    <p class="text-xs text-gray-500 dark:text-gray-400">فیلترها را تغییر دهید یا یک حساب جدید برای کاربر ثبت کنید.</p>
                </div>

                <!-- VIEW 1: Graphical Cards Grid -->
                <div v-else-if="viewMode === 'cards'" class="space-y-4">
                    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        <div
                            v-for="acc in accounts"
                            :key="acc.id"
                            class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/90 dark:border-gray-800 p-3.5 shadow-sm hover:shadow-md transition-all flex flex-col gap-3"
                        >
                            <!-- Card Top: User Info + Status -->
                            <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-100 dark:border-gray-800">
                                <div v-if="acc.user" class="flex items-center gap-2.5 min-w-0">
                                    <img
                                        v-if="acc.user.profile_pic"
                                        :src="acc.user.profile_pic"
                                        alt=""
                                        class="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-gray-100 dark:ring-gray-800 bg-gray-100"
                                    />
                                    <div v-else class="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 flex items-center justify-center text-xs font-extrabold shrink-0">
                                        {{ (acc.user.first_name || acc.user.username || '؟').slice(0, 1) }}
                                    </div>
                                    <div class="min-w-0">
                                        <p class="text-xs font-bold text-gray-900 dark:text-white truncate">
                                            {{ acc.user.full_name || acc.user.username }}
                                        </p>
                                        <p class="text-[11px] text-gray-500 dark:text-gray-400 font-mono truncate" dir="ltr">
                                            {{ acc.user.mobile || acc.user.email || `@${acc.user.username}` }}
                                        </p>
                                    </div>
                                </div>
                                <span v-else class="text-xs text-gray-400">کاربر نامشخص</span>

                                <div class="flex items-center gap-1 shrink-0">
                                    <span
                                        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border"
                                        :class="acc.is_verified
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
                                            : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'"
                                    >
                                        {{ acc.is_verified ? 'تایید شده' : 'در انتظار' }}
                                    </span>
                                </div>
                            </div>

                            <!-- Graphical Bank Card / Sheba / Account -->
                            <div class="relative group">
                                <BankAccountCard
                                    :bank="acc.bank"
                                    :kind="acc.kind"
                                    :formatted="acc.formatted || acc.number"
                                    :owner="acc.owner_name"
                                    :verified="Boolean(acc.is_verified)"
                                    :is-default="Boolean(acc.is_default)"
                                />
                                <button
                                    type="button"
                                    @click="copyNumber(acc.number)"
                                    class="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/90 dark:bg-gray-900/90 text-gray-700 dark:text-gray-200 border border-gray-200/80 dark:border-gray-700 text-[10px] font-bold shadow-sm hover:bg-white dark:hover:bg-gray-800 transition-all cursor-pointer opacity-90 group-hover:opacity-100"
                                    title="کپی شماره"
                                >
                                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <rect x="9" y="9" width="13" height="13" rx="2" />
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                    </svg>
                                    <span>کپی</span>
                                </button>
                            </div>

                            <!-- Card Footer: Action Buttons -->
                            <div class="mt-auto pt-2.5 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-1.5">
                                <div class="flex flex-wrap items-center gap-1.5">
                                    <button
                                        v-can="'bank_accounts.update_all'"
                                        type="button"
                                        @click="toggleVerify(acc)"
                                        class="h-8 px-2.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer"
                                        :class="acc.is_verified
                                            ? 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 dark:hover:bg-gray-700'
                                            : 'bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600 shadow-sm'"
                                    >
                                        {{ acc.is_verified ? 'لغو تایید' : 'تایید حساب' }}
                                    </button>
                                    <button
                                        v-if="!acc.is_default"
                                        v-can="'bank_accounts.update_all'"
                                        type="button"
                                        @click="makeDefault(acc)"
                                        class="h-8 px-2.5 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/60 transition-all cursor-pointer"
                                    >
                                        پیش‌فرض
                                    </button>
                                </div>
                                <div class="flex items-center gap-1.5">
                                    <button
                                        v-can="'bank_accounts.update_all'"
                                        type="button"
                                        @click="openEditModal(acc)"
                                        class="h-8 px-2.5 rounded-xl text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/60 transition-all cursor-pointer"
                                    >
                                        ویرایش
                                    </button>
                                    <button
                                        v-can="'bank_accounts.delete_all'"
                                        type="button"
                                        @click="openDeleteModal(acc)"
                                        class="h-8 px-2.5 rounded-xl text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/60 transition-all cursor-pointer"
                                    >
                                        حذف
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div v-if="pagination.last_page > 1" class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/90 dark:border-gray-800 p-4 flex justify-center shadow-sm">
                        <PaginationComponent dir="ltr" :pagination="pagination" @updatePage="onPageChange" />
                    </div>
                </div>

                <!-- VIEW 2: Table View -->
                <div v-else class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/90 dark:border-gray-800 shadow-sm overflow-hidden">
                    <div class="overflow-x-auto">
                        <table class="w-full text-right text-xs">
                            <thead class="bg-gray-50 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-800">
                                <tr>
                                    <th class="py-3.5 px-4 font-bold">کاربر</th>
                                    <th class="py-3.5 px-3 font-bold">بانک</th>
                                    <th class="py-3.5 px-3 font-bold">نوع</th>
                                    <th class="py-3.5 px-3 font-bold">شماره شبا / کارت / حساب</th>
                                    <th class="py-3.5 px-3 font-bold">صاحب حساب</th>
                                    <th class="py-3.5 px-3 font-bold">وضعیت</th>
                                    <th class="py-3.5 px-4 font-bold text-left">عملیات</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
                                <tr v-for="acc in accounts" :key="acc.id" class="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors">
                                    <td class="py-3 px-4">
                                        <div v-if="acc.user" class="flex items-center gap-2.5 min-w-0">
                                            <img
                                                v-if="acc.user.profile_pic"
                                                :src="acc.user.profile_pic"
                                                alt=""
                                                class="w-9 h-9 rounded-full object-cover shrink-0 bg-gray-100"
                                            />
                                            <div v-else class="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 flex items-center justify-center font-bold shrink-0">
                                                {{ (acc.user.first_name || acc.user.username || '؟').slice(0, 1) }}
                                            </div>
                                            <div class="min-w-0">
                                                <p class="font-bold text-gray-900 dark:text-white truncate">
                                                    {{ acc.user.full_name || acc.user.username }}
                                                </p>
                                                <p class="text-[11px] text-gray-500 dark:text-gray-400 font-mono truncate" dir="ltr">
                                                    {{ acc.user.mobile || acc.user.email || `@${acc.user.username}` }}
                                                </p>
                                            </div>
                                        </div>
                                        <span v-else class="text-gray-400">—</span>
                                    </td>
                                    <td class="py-3 px-3">
                                        <div class="flex items-center gap-2">
                                            <img
                                                v-if="acc.bank?.logo"
                                                :src="acc.bank.logo"
                                                :alt="acc.bank.short"
                                                class="w-7 h-7 rounded-lg object-contain bg-white border border-gray-100 shadow-sm shrink-0"
                                            />
                                            <span class="font-semibold text-gray-800 dark:text-gray-200">{{ acc.bank?.name || '—' }}</span>
                                        </div>
                                    </td>
                                    <td class="py-3 px-3">
                                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold border" :class="kindBadgeClass(acc.kind)">
                                            {{ kindLabel(acc.kind) }}
                                        </span>
                                    </td>
                                    <td class="py-3 px-3">
                                        <div class="flex items-center gap-1.5">
                                            <span dir="ltr" class="font-anjoman text-xs font-bold text-gray-900 dark:text-gray-100 tracking-wide">
                                                {{ acc.formatted || acc.number }}
                                            </span>
                                            <button
                                                type="button"
                                                @click="copyNumber(acc.number)"
                                                class="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                                                title="کپی"
                                            >
                                                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                                    <rect x="9" y="9" width="13" height="13" rx="2" />
                                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                                </svg>
                                            </button>
                                        </div>
                                    </td>
                                    <td class="py-3 px-3 font-semibold text-gray-700 dark:text-gray-300">{{ acc.owner_name }}</td>
                                    <td class="py-3 px-3">
                                        <div class="flex flex-wrap items-center gap-1">
                                            <span
                                                class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                                                :class="acc.is_verified
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
                                                    : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'"
                                            >
                                                {{ acc.is_verified ? 'تایید شده' : 'در انتظار تایید' }}
                                            </span>
                                            <span
                                                v-if="acc.is_default"
                                                class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                                            >
                                                پیش‌فرض
                                            </span>
                                        </div>
                                    </td>
                                    <td class="py-3 px-4">
                                        <div class="flex items-center justify-end gap-1.5">
                                            <button
                                                v-can="'bank_accounts.update_all'"
                                                type="button"
                                                @click="toggleVerify(acc)"
                                                class="h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer"
                                                :class="acc.is_verified
                                                    ? 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'
                                                    : 'bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600'"
                                            >
                                                {{ acc.is_verified ? 'لغو تایید' : 'تایید' }}
                                            </button>
                                            <button
                                                v-if="!acc.is_default"
                                                v-can="'bank_accounts.update_all'"
                                                type="button"
                                                @click="makeDefault(acc)"
                                                class="h-7 px-2.5 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/60 cursor-pointer"
                                            >
                                                پیش‌فرض
                                            </button>
                                            <button
                                                v-can="'bank_accounts.update_all'"
                                                type="button"
                                                @click="openEditModal(acc)"
                                                class="h-7 px-2.5 rounded-lg text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/60 cursor-pointer"
                                            >
                                                ویرایش
                                            </button>
                                            <button
                                                v-can="'bank_accounts.delete_all'"
                                                type="button"
                                                @click="openDeleteModal(acc)"
                                                class="h-7 px-2.5 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/60 cursor-pointer"
                                            >
                                                حذف
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div v-if="pagination.last_page > 1" class="p-4 border-t border-gray-100 dark:border-gray-800 flex justify-center">
                        <PaginationComponent dir="ltr" :pagination="pagination" @updatePage="onPageChange" />
                    </div>
                </div>
            </template>

            <!-- TAB 2: Admin / Teacher Settlements & Account Corrections -->
            <template v-else>
                <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/90 dark:border-gray-800 p-4 shadow-sm">
                    <div class="flex flex-col md:flex-row md:items-end justify-between gap-3">
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 flex-1">
                            <div class="sm:col-span-2 lg:col-span-2">
                                <label class="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                                    جستجو در تسویه‌ها
                                </label>
                                <div class="relative">
                                    <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-400">
                                        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                            <circle cx="11" cy="11" r="7" />
                                            <path d="M20 20l-3.5-3.5" stroke-linecap="round" />
                                        </svg>
                                    </span>
                                    <input
                                        v-model="settlementSearch"
                                        type="text"
                                        class="w-full h-10 pr-9 pl-3 rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:bg-white dark:focus:bg-gray-900 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none transition-all"
                                        placeholder="جستجوی نام مدیر/مدرس، شماره شبا یا کد پیگیری..."
                                        @input="debouncedFetchSettlements"
                                    />
                                </div>
                            </div>

                            <div>
                                <label class="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                                    وضعیت تسویه
                                </label>
                                <div class="relative">
                                    <select
                                        v-model="settlementStatus"
                                        @change="fetchSettlements"
                                        class="w-full h-10 px-3 pl-8 rounded-xl appearance-none bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-800 dark:text-gray-100 focus:bg-white dark:focus:bg-gray-900 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none transition-all cursor-pointer"
                                    >
                                        <option v-for="opt in settlementStatusOptions" :key="opt.value" :value="opt.value">
                                            {{ opt.label }}
                                        </option>
                                    </select>
                                    <span class="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-gray-400">
                                        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                            <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </span>
                                </div>
                            </div>
                        </div>

                        <router-link
                            :to="{ name: 'admin-settlements' }"
                            class="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-amber-400 hover:bg-amber-500 text-gray-950 text-xs font-bold shadow-sm shrink-0 transition-all"
                        >
                            <span>مدیریت کامل تسویه‌حساب‌ها</span>
                            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
                            </svg>
                        </router-link>
                    </div>
                </div>

                <div
                    v-if="!loading && settlements.length === 0"
                    class="bg-white dark:bg-gray-900 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 p-10 text-center"
                >
                    <p class="text-sm font-bold text-gray-700 dark:text-gray-200">درخواست تسویه یا اصلاح حسابی یافت نشد</p>
                </div>

                <div v-else class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/90 dark:border-gray-800 shadow-sm overflow-hidden">
                    <div class="overflow-x-auto">
                        <table class="w-full text-right text-xs">
                            <thead class="bg-gray-50 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-800">
                                <tr>
                                    <th class="py-3.5 px-4 font-bold">کاربر / مدرس</th>
                                    <th class="py-3.5 px-3 font-bold">مبلغ</th>
                                    <th class="py-3.5 px-3 font-bold">مقصد واریز (شبا/بانک)</th>
                                    <th class="py-3.5 px-3 font-bold">وضعیت</th>
                                    <th class="py-3.5 px-3 font-bold">تاریخ</th>
                                    <th class="py-3.5 px-4 font-bold text-left">عملیات</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
                                <tr v-for="s in settlements" :key="s.id" class="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors">
                                    <td class="py-3 px-4 font-bold text-gray-900 dark:text-white">
                                        {{ s.teacher?.name || s.teacher?.username || s.user?.full_name || '—' }}
                                    </td>
                                    <td class="py-3 px-3 font-anjoman font-bold text-gray-900 dark:text-gray-100">
                                        {{ formatNumber(s.amount || s.net_amount) }} تومان
                                    </td>
                                    <td class="py-3 px-3">
                                        <span dir="ltr" class="font-mono text-[11px] text-gray-700 dark:text-gray-300">
                                            {{ s.payout_target || s.bank_account?.formatted || '—' }}
                                        </span>
                                    </td>
                                    <td class="py-3 px-3">
                                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border" :class="settlementBadgeClass(s.status)">
                                            {{ s.status_label || s.status }}
                                        </span>
                                    </td>
                                    <td class="py-3 px-3 text-gray-500 dark:text-gray-400">
                                        {{ s.created_at ? new Date(s.created_at).toLocaleDateString('fa-IR') : '—' }}
                                    </td>
                                    <td class="py-3 px-4 text-left">
                                        <button
                                            v-if="s.teacher?.id || s.user_id"
                                            type="button"
                                            @click="filterByUser(s.teacher?.id || s.user_id)"
                                            class="h-7 px-3 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/60 cursor-pointer"
                                        >
                                            مشاهده حساب‌های بانکی
                                        </button>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </template>
        </div>

        <!-- Create / Edit Bank Account Sheet -->
        <BottomSheetDrawer
            v-model="sheetOpen"
            :initialHeight="0.72"
            :maxHeight="0.92"
            :minHeight="0.45"
            :panelClass="'bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 rounded-t-3xl lg:rounded-b-3xl lg:w-[32rem] shadow-2xl'"
            :contentClass="'px-5 pb-5 overflow-auto custom-scrollbar hover-scrollbar'"
            :backdropClass="'bg-black/50 backdrop-blur-sm'"
        >
            <div class="space-y-3.5 pt-2">
                <div class="flex items-center justify-between pb-2.5 border-b border-gray-100 dark:border-gray-800">
                    <div class="flex items-center gap-2">
                        <span class="w-8 h-8 rounded-xl bg-amber-400/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
                                <path d="M2.5 10h19" stroke-linecap="round" />
                            </svg>
                        </span>
                        <h3 class="text-sm font-bold text-gray-900 dark:text-white">
                            {{ editingAccount ? 'ویرایش حساب بانکی' : 'افزودن حساب بانکی' }}
                        </h3>
                    </div>
                    <button
                        type="button"
                        @click="sheetOpen = false"
                        class="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 hover:text-gray-800 dark:hover:text-white flex items-center justify-center text-sm cursor-pointer"
                    >
                        ×
                    </button>
                </div>

                <!-- Compact Live Preview Strip -->
                <div class="rounded-xl bg-gray-50/90 dark:bg-gray-800/50 border border-gray-200/80 dark:border-gray-700/80 p-3 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-10 h-10 rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700 flex items-center justify-center shrink-0 overflow-hidden">
                            <img v-if="previewBank?.logo" :src="previewBank.logo" :alt="previewBank.short" class="w-7 h-7 object-contain" />
                            <svg v-else class="w-5 h-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                                <rect x="2" y="5" width="20" height="14" rx="2.5" />
                                <path d="M2 10h20" />
                            </svg>
                        </div>
                        <div class="min-w-0">
                            <div class="flex items-center gap-1.5">
                                <span class="text-xs font-bold text-gray-900 dark:text-white truncate">
                                    {{ previewBank?.name || 'بانک نامشخص' }}
                                </span>
                                <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-200/70 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
                                    {{ kindLabel(form.kind) }}
                                </span>
                            </div>
                            <p dir="ltr" class="font-anjoman text-xs font-semibold text-gray-600 dark:text-gray-300 truncate mt-0.5 text-right">
                                {{ inspectResult?.formatted || form.number || '—' }}
                            </p>
                        </div>
                    </div>
                    <div class="flex flex-col items-end gap-1 shrink-0">
                        <span
                            class="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                            :class="form.is_verified ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'"
                        >
                            {{ form.is_verified ? 'تاییدشده' : 'در انتظار' }}
                        </span>
                        <span v-if="form.is_default" class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-900 text-white dark:bg-white dark:text-gray-900">
                            پیش‌فرض
                        </span>
                    </div>
                </div>

                <!-- User Picker (Create mode only) -->
                <div v-if="!editingAccount" class="relative">
                    <label class="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1.5">انتخاب کاربر *</label>
                    <div v-if="selectedUser" class="flex items-center justify-between gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-2.5">
                        <div class="min-w-0">
                            <p class="text-xs font-bold text-gray-900 dark:text-white truncate">
                                {{ selectedUser.first_name }} {{ selectedUser.last_name }} (@{{ selectedUser.username }})
                            </p>
                            <p class="text-[11px] text-gray-500 font-mono" dir="ltr">{{ selectedUser.mobile || selectedUser.email }}</p>
                        </div>
                        <button type="button" @click="selectedUser = null; form.user_id = null" class="text-xs text-rose-600 font-bold cursor-pointer">تغییر</button>
                    </div>
                    <template v-else>
                        <input
                            v-model="userQuery"
                            type="text"
                            class="w-full h-10 px-3 rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:bg-white dark:focus:bg-gray-900 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none"
                            placeholder="نام، نام کاربری یا موبایل کاربر را جستجو کنید..."
                            @input="debouncedSearchUsers"
                        />
                        <div v-if="userResults.length > 0" class="mt-1.5 max-h-44 overflow-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700 shadow-lg">
                            <button
                                v-for="u in userResults"
                                :key="u.id"
                                type="button"
                                @click="pickUser(u)"
                                class="w-full text-right px-3 py-2 text-xs hover:bg-amber-50 dark:hover:bg-gray-700 flex items-center justify-between gap-2 cursor-pointer"
                            >
                                <span class="font-semibold text-gray-900 dark:text-white">{{ u.first_name }} {{ u.last_name }} (@{{ u.username }})</span>
                                <span dir="ltr" class="text-[11px] text-gray-500 font-mono">{{ u.mobile || u.email }}</span>
                            </button>
                        </div>
                    </template>
                </div>

                <!-- Kind Tabs -->
                <div>
                    <label class="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1.5">نوع حساب</label>
                    <div class="grid grid-cols-3 gap-2">
                        <button
                            v-for="item in kinds"
                            :key="item.value"
                            type="button"
                            class="h-10 rounded-xl text-xs font-bold border transition-all cursor-pointer"
                            :class="form.kind === item.value
                                ? 'bg-amber-400 text-gray-950 border-amber-400 shadow-sm'
                                : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100'"
                            @click="setKind(item.value)"
                        >
                            {{ item.label }}
                        </button>
                    </div>
                </div>

                <!-- Number + Live Bank Detection -->
                <div>
                    <label class="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1.5">{{ numberLabel }}</label>
                    <input
                        v-model="form.number"
                        type="text"
                        class="w-full h-10 px-3 rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 font-anjoman text-sm font-bold text-gray-900 dark:text-white placeholder:text-gray-400 focus:bg-white dark:focus:bg-gray-900 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none"
                        dir="ltr"
                        :placeholder="numberPlaceholder"
                        @input="inspectNumber"
                    />
                    <div v-if="inspectResult?.bank" class="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-gray-800 text-xs text-gray-800 dark:text-gray-200">
                        <img :src="inspectResult.bank.logo" :alt="inspectResult.bank.short" class="w-6 h-6 object-contain bg-white rounded-md p-0.5" />
                        <span class="font-bold">{{ inspectResult.bank.name }}</span>
                    </div>
                </div>

                <!-- Bank Picker for Account Kind -->
                <div v-if="form.kind === 'account'" class="relative">
                    <label class="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1.5">بانک</label>
                    <button
                        type="button"
                        class="w-full h-10 px-3 rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-900 dark:text-white flex items-center gap-2 text-right cursor-pointer"
                        @click="bankOpen = !bankOpen"
                    >
                        <img v-if="selectedBank?.logo" :src="selectedBank.logo" :alt="selectedBank.short" class="w-6 h-6 object-contain rounded bg-white p-0.5" />
                        <span class="truncate">{{ selectedBank?.name || 'انتخاب بانک' }}</span>
                    </button>
                    <div v-if="bankOpen" class="mt-1.5 w-full rounded-2xl bg-white dark:bg-gray-800 shadow-xl border border-gray-200 dark:border-gray-700 p-2 max-h-56 overflow-auto space-y-1">
                        <button
                            v-for="b in banks"
                            :key="b.code"
                            type="button"
                            class="w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                            @click="form.bank_code = b.code; bankOpen = false; inspectNumber()"
                        >
                            <img :src="b.logo" :alt="b.short" class="w-6 h-6 object-contain rounded bg-white p-0.5" />
                            <span>{{ b.name }}</span>
                        </button>
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1.5">نام صاحب حساب *</label>
                    <input
                        v-model="form.owner_name"
                        type="text"
                        class="w-full h-10 px-3 rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:bg-white dark:focus:bg-gray-900 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 focus:outline-none"
                        placeholder="نام و نام خانوادگی مطابق کارت/شبا"
                    />
                </div>

                <!-- Refined Toggle Switches -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                        type="button"
                        @click="form.is_verified = !form.is_verified"
                        class="flex items-center justify-between gap-2 rounded-xl border border-gray-200/80 dark:border-gray-700/80 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer transition-colors"
                    >
                        <span>حساب تاییدشده</span>
                        <span
                            class="relative inline-flex h-5 w-10 shrink-0 rounded-full transition-colors duration-200"
                            :class="form.is_verified ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'"
                        >
                            <span
                                class="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all duration-200"
                                :class="form.is_verified ? 'start-5' : 'start-0.5'"
                            ></span>
                        </span>
                    </button>

                    <button
                        type="button"
                        @click="form.is_default = !form.is_default"
                        class="flex items-center justify-between gap-2 rounded-xl border border-gray-200/80 dark:border-gray-700/80 bg-gray-50/70 dark:bg-gray-800/40 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer transition-colors"
                    >
                        <span>حساب پیش‌فرض کاربر</span>
                        <span
                            class="relative inline-flex h-5 w-10 shrink-0 rounded-full transition-colors duration-200"
                            :class="form.is_default ? 'bg-amber-400' : 'bg-gray-300 dark:bg-gray-600'"
                        >
                            <span
                                class="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all duration-200"
                                :class="form.is_default ? 'start-5' : 'start-0.5'"
                            ></span>
                        </span>
                    </button>
                </div>

                <div class="flex items-center justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                    <button
                        type="button"
                        @click="sheetOpen = false"
                        class="h-9 px-4 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer"
                    >
                        انصراف
                    </button>
                    <button
                        type="button"
                        :disabled="saving"
                        @click="saveAccount"
                        class="h-9 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-gray-900 text-xs font-bold disabled:opacity-60 cursor-pointer"
                    >
                        {{ saving ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}
                    </button>
                </div>
            </div>
        </BottomSheetDrawer>

        <!-- Delete Confirmation BottomSheet -->
        <BottomSheetDrawer
            v-model="deleteSheetOpen"
            :initialHeight="0.4"
            :maxHeight="0.58"
            :minHeight="0.32"
            :panelClass="'bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 rounded-t-3xl lg:rounded-b-3xl lg:w-[27rem] shadow-2xl'"
            :contentClass="'px-5 pb-5 overflow-auto'"
            :backdropClass="'bg-black/50 backdrop-blur-sm'"
        >
            <div v-if="deletingAccount" class="space-y-4 pt-2">
                <div class="flex items-start gap-3">
                    <span class="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                        <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                        </svg>
                    </span>
                    <div>
                        <h3 class="text-sm font-bold text-gray-900 dark:text-white">حذف حساب بانکی</h3>
                        <p class="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                            آیا از حذف این حساب بانکی اطمینان دارید؟ این عملیات قابل بازگشت نیست.
                        </p>
                    </div>
                </div>

                <div class="rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 p-3 flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700 flex items-center justify-center shrink-0">
                        <img v-if="deletingAccount.bank?.logo" :src="deletingAccount.bank.logo" :alt="deletingAccount.bank.short" class="w-6 h-6 object-contain" />
                        <span v-else class="text-xs font-bold text-gray-400">؟</span>
                    </div>
                    <div class="min-w-0 flex-1">
                        <p class="text-xs font-bold text-gray-900 dark:text-white truncate">
                            {{ deletingAccount.bank?.name || 'بانک' }} · {{ deletingAccount.owner_name }}
                        </p>
                        <p dir="ltr" class="font-anjoman text-xs text-gray-600 dark:text-gray-300 truncate text-right mt-0.5">
                            {{ deletingAccount.formatted || deletingAccount.number }}
                        </p>
                    </div>
                </div>

                <div class="flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                    <button
                        type="button"
                        :disabled="deleting"
                        @click="deleteSheetOpen = false"
                        class="h-9 px-4 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer"
                    >
                        انصراف
                    </button>
                    <button
                        type="button"
                        :disabled="deleting"
                        @click="confirmDeleteAccount"
                        class="h-9 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                    >
                        {{ deleting ? 'در حال حذف...' : 'بله، حذف شود' }}
                    </button>
                </div>
            </div>
        </BottomSheetDrawer>

        <LoadingComponent v-if="loading" />
    </AdminMasterPage>
</template>

<script>
import AdminMasterPage from "@/views/page/admin/layouts/AdminMasterPage.vue";
import LoadingComponent from "@/views/components/LoadingComponent.vue";
import PaginationComponent from "@/views/components/home/PaginationComponent.vue";
import BottomSheetDrawer from "@/views/components/common/BottomSheetDrawer.vue";
import AdminReportStatCard from "@/views/components/admin/report/AdminReportStatCard.vue";
import BankAccountCard from "@/views/page/admin/payment/BankAccountCard.vue";
import axiosInstance from "@/store/axiosInstance";
import debounce from "lodash/debounce";
import { toast } from "vue3-toastify";

const CARD_BINS = {
    "603799": "017", "589210": "015", "639607": "058", "627961": "011",
    "603770": "016", "628023": "014", "627760": "021", "502908": "022",
    "627353": "018", "585983": "018", "627648": "020", "207177": "020",
    "627412": "055", "622106": "054", "639194": "054", "627884": "054",
    "502229": "057", "639347": "057", "621986": "056", "639346": "059",
    "502806": "061", "504706": "061", "502938": "066", "603769": "019",
    "610433": "012", "991975": "012", "627488": "053", "502910": "053",
    "505416": "064", "505426": "064", "636214": "062", "627381": "063",
    "639599": "052", "505801": "073", "639370": "079", "606373": "060",
    "504172": "070", "505785": "069", "636949": "065", "505809": "078",
    "585947": "078", "581874": "095", "606256": "075", "507677": "080",
    "636795": "010", "628157": "051", "589463": "013",
};

export default {
    components: {
        AdminMasterPage,
        LoadingComponent,
        PaginationComponent,
        BottomSheetDrawer,
        AdminReportStatCard,
        BankAccountCard,
    },
    data() {
        return {
            activeTab: "accounts",
            viewMode: "cards",
            loading: false,
            saving: false,
            accounts: [],
            banks: [],
            stats: { total: 0, sheba_count: 0, card_count: 0, account_count: 0, verified_count: 0, unverified_count: 0 },
            pagination: { current_page: 1, last_page: 1, total: 0, per_page: 20 },
            searchKey: "",
            filterKind: "",
            filterBank: "",
            filterVerified: "",
            filterUserId: null,
            // Settlements tab
            settlements: [],
            settlementSearch: "",
            settlementStatus: "",
            // Modal
            sheetOpen: false,
            deleteSheetOpen: false,
            deletingAccount: null,
            deleting: false,
            editingAccount: null,
            selectedUser: null,
            userQuery: "",
            userResults: [],
            bankOpen: false,
            inspectResult: null,
            form: {
                user_id: null,
                kind: "sheba",
                number: "",
                owner_name: "",
                bank_code: "",
                is_default: false,
                is_verified: true,
            },
            kinds: [
                { value: "sheba", label: "شماره شبا" },
                { value: "card", label: "شماره کارت" },
                { value: "account", label: "شماره حساب" },
            ],
        };
    },
    computed: {
        hasActiveFilters() {
            return Boolean(this.searchKey || this.filterKind || this.filterBank || this.filterVerified !== "" || this.filterUserId);
        },
        kindOptions() {
            return [
                { value: "", label: "همه انواع" },
                { value: "sheba", label: "شماره شبا" },
                { value: "card", label: "شماره کارت" },
                { value: "account", label: "شماره حساب" },
            ];
        },
        bankFilterOptions() {
            return [{ value: "", label: "همه بانک‌ها" }, ...this.banks.map((b) => ({ value: b.code, label: b.name }))];
        },
        verifiedOptions() {
            return [
                { value: "", label: "همه وضعیت‌ها" },
                { value: "1", label: "تایید شده" },
                { value: "0", label: "در انتظار تایید" },
            ];
        },
        settlementStatusOptions() {
            return [
                { value: "", label: "همه وضعیت‌ها" },
                { value: "pending", label: "در انتظار" },
                { value: "approved", label: "تایید شده" },
                { value: "paid", label: "پرداخت شده" },
                { value: "rejected", label: "رد شده" },
            ];
        },
        selectedBank() {
            return this.banks.find((b) => b.code === this.form.bank_code) || null;
        },
        previewBank() {
            return this.inspectResult?.bank || this.selectedBank || null;
        },
        numberLabel() {
            if (this.form.kind === "sheba") return "شماره شبا (۲۴ رقم بعد از IR)";
            if (this.form.kind === "card") return "شماره کارت ۱۶ رقمی";
            return "شماره حساب";
        },
        numberPlaceholder() {
            if (this.form.kind === "sheba") return "IR000000000000000000000000";
            if (this.form.kind === "card") return "6037-9900-0000-0000";
            return "1234567890";
        },
    },
    created() {
        this.debouncedFetchAccounts = debounce(() => {
            this.pagination.current_page = 1;
            this.fetchAccounts();
        }, 350);
        this.debouncedFetchSettlements = debounce(() => this.fetchSettlements(), 350);
        this.debouncedSearchUsers = debounce(() => this.searchUsers(), 300);
        this.debouncedRemoteInspect = debounce(() => this.remoteInspectNumber(), 200);
    },
    mounted() {
        document.title = "مدیریت حساب‌های بانکی و شبا";
        this.fetchAccounts();
    },
    methods: {
        formatNumber(n) {
            return n == null ? "—" : Number(n).toLocaleString("fa-IR");
        },
        bankNameByCode(code) {
            return this.banks.find((b) => b.code === code)?.name || code;
        },
        kindLabel(k) {
            if (k === "sheba") return "شبا";
            if (k === "card") return "کارت";
            return "حساب";
        },
        kindBadgeClass(k) {
            if (k === "sheba") return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60";
            if (k === "card") return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60";
            return "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60";
        },
        settlementBadgeClass(status) {
            if (status === "paid") return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60";
            if (status === "approved") return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60";
            if (status === "rejected") return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60";
            return "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60";
        },
        switchTab(tab) {
            this.activeTab = tab;
            if (tab === "settlements" && this.settlements.length === 0) {
                this.fetchSettlements();
            }
        },
        resetFilters() {
            this.searchKey = "";
            this.filterKind = "";
            this.filterBank = "";
            this.filterVerified = "";
            this.filterUserId = null;
            this.applyFilters();
        },
        applyFilters() {
            this.pagination.current_page = 1;
            this.fetchAccounts();
        },
        onPageChange(p) {
            this.pagination.current_page = p;
            this.fetchAccounts();
        },
        async fetchAccounts() {
            this.loading = true;
            try {
                const { data } = await axiosInstance.post("/admin/bank-accounts/all", {
                    page: this.pagination.current_page,
                    perPage: 20,
                    search: this.searchKey,
                    kind: this.filterKind || undefined,
                    bank_code: this.filterBank || undefined,
                    is_verified: this.filterVerified !== "" ? this.filterVerified : undefined,
                    user_id: this.filterUserId || undefined,
                });
                this.accounts = data.accounts || [];
                this.stats = data.stats || this.stats;
                this.banks = data.banks || this.banks;
                this.pagination = data.pagination || this.pagination;
            } catch (e) {
                toast.error(e?.response?.data?.message || "خطا در دریافت حساب‌های بانکی", { theme: "colored" });
            } finally {
                this.loading = false;
            }
        },
        async fetchSettlements() {
            this.loading = true;
            try {
                const { data } = await axiosInstance.post("/admin/settlements", {
                    search: this.settlementSearch || undefined,
                    status: this.settlementStatus || undefined,
                    perPage: 25,
                });
                this.settlements = data.settlements || data.data || [];
            } catch {
                this.settlements = [];
            } finally {
                this.loading = false;
            }
        },
        filterByUser(userId) {
            this.filterUserId = userId;
            this.activeTab = "accounts";
            this.pagination.current_page = 1;
            this.fetchAccounts();
        },
        async searchUsers() {
            try {
                const { data } = await axiosInstance.get("/admin/bank-accounts/users", { params: { q: this.userQuery } });
                this.userResults = data.users || [];
            } catch {
                this.userResults = [];
            }
        },
        pickUser(u) {
            this.selectedUser = u;
            this.form.user_id = u.id;
            if (!this.form.owner_name) {
                this.form.owner_name = `${u.first_name || ""} ${u.last_name || ""}`.trim();
            }
            this.userResults = [];
        },
        openCreateModal() {
            this.editingAccount = null;
            this.selectedUser = null;
            this.userQuery = "";
            this.userResults = [];
            this.inspectResult = null;
            this.bankOpen = false;
            this.form = { user_id: null, kind: "sheba", number: "", owner_name: "", bank_code: "", is_default: false, is_verified: true };
            this.sheetOpen = true;
        },
        openEditModal(acc) {
            this.editingAccount = acc;
            this.selectedUser = acc.user;
            this.inspectResult = acc.bank ? { bank: acc.bank, formatted: acc.formatted } : null;
            this.bankOpen = false;
            this.form = {
                user_id: acc.user_id,
                kind: acc.kind,
                number: acc.number,
                owner_name: acc.owner_name,
                bank_code: acc.bank?.code || "",
                is_default: acc.is_default,
                is_verified: acc.is_verified,
            };
            this.sheetOpen = true;
        },
        setKind(k) {
            this.form.kind = k;
            this.inspectNumber();
        },
        inspectNumber() {
            const raw = String(this.form.number || "").trim();
            if (!raw) {
                this.inspectResult = null;
                return;
            }
            // Instant client-side bank detection & formatting (0ms)
            const digits = raw.replace(/[^0-9]/g, "");
            let detectedCode = null;
            let formatted = raw;

            if (this.form.kind === "sheba") {
                const body = digits.slice(0, 24);
                formatted = body ? `IR${body.replace(/(.{4})/g, "$1 ").trim()}` : raw;
                if (body.length >= 5) {
                    detectedCode = body.slice(2, 5);
                }
            } else if (this.form.kind === "card") {
                const cardDigits = digits.slice(0, 16);
                formatted = cardDigits ? cardDigits.replace(/(.{4})/g, "$1-").replace(/-$/, "") : raw;
                if (cardDigits.length >= 6) {
                    detectedCode = CARD_BINS[cardDigits.slice(0, 6)] || null;
                }
            } else {
                detectedCode = this.form.bank_code || null;
            }

            const detectedBank = detectedCode
                ? this.banks.find((b) => b.code === detectedCode) || null
                : null;

            this.inspectResult = {
                ...(this.inspectResult || {}),
                formatted,
                bank: detectedBank || (this.form.kind === "account" ? this.selectedBank : null),
            };

            this.debouncedRemoteInspect();
        },
        async remoteInspectNumber() {
            if (!this.form.number) return;
            try {
                const { data } = await axiosInstance.post("/admin/bank-accounts/inspect", {
                    kind: this.form.kind,
                    number: this.form.number,
                    bank_code: this.form.bank_code || undefined,
                });
                if (data?.result) {
                    this.inspectResult = data.result;
                }
            } catch {
                /* silent */
            }
        },
        async saveAccount() {
            if (!this.editingAccount && !this.form.user_id) {
                toast.error("لطفاً کاربر را انتخاب کنید.", { theme: "colored" });
                return;
            }
            this.saving = true;
            try {
                if (this.editingAccount) {
                    await axiosInstance.post(`/admin/bank-accounts/manage/${this.editingAccount.id}/update`, this.form);
                    toast.success("حساب بانکی به‌روزرسانی شد.", { theme: "colored" });
                } else {
                    await axiosInstance.post("/admin/bank-accounts/manage/store", this.form);
                    toast.success("حساب بانکی با موفقیت ثبت شد.", { theme: "colored" });
                }
                this.sheetOpen = false;
                await this.fetchAccounts();
            } catch (e) {
                toast.error(e?.response?.data?.message || "خطا در ذخیره حساب بانکی", { theme: "colored" });
            } finally {
                this.saving = false;
            }
        },
        async toggleVerify(acc) {
            try {
                const { data } = await axiosInstance.post(`/admin/bank-accounts/manage/${acc.id}/toggle-verify`);
                acc.is_verified = data.account.is_verified;
                toast.success(data.message, { theme: "colored" });
                this.fetchAccounts();
            } catch (e) {
                toast.error(e?.response?.data?.message || "خطا در تغییر وضعیت تایید", { theme: "colored" });
            }
        },
        async makeDefault(acc) {
            try {
                const { data } = await axiosInstance.post(`/admin/bank-accounts/manage/${acc.id}/default`);
                toast.success(data.message, { theme: "colored" });
                this.fetchAccounts();
            } catch (e) {
                toast.error(e?.response?.data?.message || "خطا در تنظیم پیش‌فرض", { theme: "colored" });
            }
        },
        openDeleteModal(acc) {
            this.deletingAccount = acc;
            this.deleteSheetOpen = true;
        },
        async confirmDeleteAccount() {
            if (!this.deletingAccount) return;
            this.deleting = true;
            try {
                const { data } = await axiosInstance.delete(`/admin/bank-accounts/manage/${this.deletingAccount.id}`);
                toast.success(data.message || "حساب حذف شد.", { theme: "colored" });
                this.deleteSheetOpen = false;
                this.deletingAccount = null;
                this.fetchAccounts();
            } catch (e) {
                toast.error(e?.response?.data?.message || "خطا در حذف حساب", { theme: "colored" });
            } finally {
                this.deleting = false;
            }
        },
        async copyNumber(num) {
            try {
                await navigator.clipboard.writeText(num);
                toast.success("شماره کپی شد.", { theme: "colored" });
            } catch {
                /* ignore */
            }
        },
    },
};
</script>
