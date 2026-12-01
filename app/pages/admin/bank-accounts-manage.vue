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
                :class="BTN_SECONDARY"
            >
                <span class="flex items-center gap-1.5">
                    افزودن حساب بانکی
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <path d="M12 3a1 1 0 0 0-1 1v7H4a1 1 0 1 0 0 2h7v7a1 1 0 1 0 2 0v-7h7a1 1 0 1 0 0-2h-7V4a1 1 0 0 0-1-1z" fill="currentColor" />
                    </svg>
                </span>
            </button>
        </template>

        <div class="w-full max-w-screen-xl mx-auto px-2 md:px-3 min-w-0 space-y-5 pb-8">
            <!-- Header & Tabs -->
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h1 class="text-base md:text-lg font-bold text-gray-900 dark:text-white">
                        مدیریت جامع حساب‌های بانکی، شبا و تسویه‌ها
                    </h1>
                    <p class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        مشاهده، تایید و ویرایش کارت‌ها و شباهای ثبت‌شده کاربران و پیگیری تسویه‌حساب‌ها
                    </p>
                </div>

                <div class="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1 self-start sm:self-auto">
                    <button
                        type="button"
                        @click="switchTab('accounts')"
                        class="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
                        :class="activeTab === 'accounts'
                            ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'"
                    >
                        حساب‌ها، شبا و کارت‌ها
                    </button>
                    <button
                        v-can="'settlements.view'"
                        type="button"
                        @click="switchTab('settlements')"
                        class="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
                        :class="activeTab === 'settlements'
                            ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'"
                    >
                        درخواست‌های تسویه و اصلاح حساب
                    </button>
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

                <!-- Filters -->
                <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-3.5 shadow-sm">
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                        <div class="sm:col-span-2">
                            <input
                                v-model="searchKey"
                                type="text"
                                class="form-input"
                                placeholder="جستجو بر اساس نام کاربر، موبایل، شماره شبا/کارت یا صاحب حساب..."
                                @input="debouncedFetchAccounts"
                            />
                        </div>
                        <AdminFilterSelect v-model="filterKind" label="نوع" :options="kindOptions" @update:modelValue="applyFilters" />
                        <AdminFilterSelect v-model="filterBank" label="بانک" :options="bankFilterOptions" @update:modelValue="applyFilters" />
                        <AdminFilterSelect v-model="filterVerified" label="وضعیت" :options="verifiedOptions" @update:modelValue="applyFilters" />
                    </div>
                </div>

                <!-- Empty State -->
                <div
                    v-if="!loading && accounts.length === 0"
                    class="bg-white dark:bg-gray-900 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 p-10 text-center"
                >
                    <p class="text-sm font-bold text-gray-700 dark:text-gray-200">هیچ حساب بانکی با این فیلتر یافت نشد</p>
                    <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">فیلترها را تغییر دهید یا یک حساب جدید برای کاربر ثبت کنید.</p>
                </div>

                <!-- Desktop Table + Mobile Cards -->
                <div v-else class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 shadow-sm overflow-hidden">
                    <!-- Desktop Table -->
                    <div class="hidden lg:block overflow-x-auto">
                        <table class="w-full text-right text-xs">
                            <thead class="bg-gray-50/90 dark:bg-gray-800/70 text-gray-500 dark:text-gray-400 border-b border-gray-200/80 dark:border-gray-800">
                                <tr>
                                    <th class="py-3 px-4 font-semibold">کاربر</th>
                                    <th class="py-3 px-3 font-semibold">بانک</th>
                                    <th class="py-3 px-3 font-semibold">نوع</th>
                                    <th class="py-3 px-3 font-semibold">شماره شبا / کارت / حساب</th>
                                    <th class="py-3 px-3 font-semibold">صاحب حساب</th>
                                    <th class="py-3 px-3 font-semibold">وضعیت</th>
                                    <th class="py-3 px-4 font-semibold text-left">عملیات</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
                                <tr v-for="acc in accounts" :key="acc.id" class="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors">
                                    <td class="py-3 px-4">
                                        <div v-if="acc.user" class="flex items-center gap-2.5 min-w-0">
                                            <img
                                                v-if="acc.user.profile_pic"
                                                :src="acc.user.profile_pic"
                                                alt=""
                                                class="w-9 h-9 rounded-full object-cover shrink-0 bg-gray-100"
                                            />
                                            <div v-else class="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 flex items-center justify-center font-bold shrink-0">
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
                                                class="w-7 h-7 rounded-lg object-contain bg-white shadow-sm shrink-0"
                                            />
                                            <span class="font-semibold text-gray-800 dark:text-gray-200">{{ acc.bank?.name || '—' }}</span>
                                        </div>
                                    </td>
                                    <td class="py-3 px-3">
                                        <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold" :class="kindBadgeClass(acc.kind)">
                                            {{ kindLabel(acc.kind) }}
                                        </span>
                                    </td>
                                    <td class="py-3 px-3">
                                        <div class="flex items-center gap-1.5">
                                            <span dir="ltr" class="font-anjoman text-xs font-bold text-gray-800 dark:text-gray-100 tracking-wide">
                                                {{ acc.formatted || acc.number }}
                                            </span>
                                            <button
                                                type="button"
                                                @click="copyNumber(acc.number)"
                                                class="p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
                                                title="کپی"
                                            >
                                                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                                    <rect x="9" y="9" width="13" height="13" rx="2" />
                                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                                </svg>
                                            </button>
                                        </div>
                                    </td>
                                    <td class="py-3 px-3 font-medium text-gray-700 dark:text-gray-300">{{ acc.owner_name }}</td>
                                    <td class="py-3 px-3">
                                        <div class="flex flex-wrap items-center gap-1">
                                            <span
                                                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold"
                                                :class="acc.is_verified
                                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'"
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
                                                class="h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors"
                                                :class="acc.is_verified
                                                    ? 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                                                    : 'bg-emerald-500 text-white hover:bg-emerald-600'"
                                            >
                                                {{ acc.is_verified ? 'لغو تایید' : 'تایید' }}
                                            </button>
                                            <button
                                                v-if="!acc.is_default"
                                                v-can="'bank_accounts.update_all'"
                                                type="button"
                                                @click="makeDefault(acc)"
                                                class="h-7 px-2.5 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300"
                                            >
                                                پیش‌فرض
                                            </button>
                                            <button
                                                v-can="'bank_accounts.update_all'"
                                                type="button"
                                                @click="openEditModal(acc)"
                                                class="h-7 px-2.5 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300"
                                            >
                                                ویرایش
                                            </button>
                                            <button
                                                v-can="'bank_accounts.delete_all'"
                                                type="button"
                                                @click="removeAccount(acc)"
                                                class="h-7 px-2.5 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-300"
                                            >
                                                حذف
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <!-- Mobile Cards -->
                    <div class="lg:hidden divide-y divide-gray-100 dark:divide-gray-800">
                        <div v-for="acc in accounts" :key="acc.id" class="p-3.5 space-y-3">
                            <div class="flex items-center justify-between gap-2">
                                <div v-if="acc.user" class="flex items-center gap-2 min-w-0">
                                    <img v-if="acc.user.profile_pic" :src="acc.user.profile_pic" alt="" class="w-8 h-8 rounded-full object-cover shrink-0" />
                                    <div v-else class="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-bold shrink-0">
                                        {{ (acc.user.first_name || acc.user.username || '؟').slice(0, 1) }}
                                    </div>
                                    <div class="min-w-0">
                                        <p class="text-xs font-bold text-gray-900 dark:text-white truncate">{{ acc.user.full_name || acc.user.username }}</p>
                                        <p class="text-[11px] text-gray-500 font-mono truncate" dir="ltr">{{ acc.user.mobile || acc.user.username }}</p>
                                    </div>
                                </div>
                                <span
                                    class="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold"
                                    :class="acc.is_verified ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'"
                                >
                                    {{ acc.is_verified ? 'تایید شده' : 'در انتظار' }}
                                </span>
                            </div>

                            <div class="flex items-center justify-between gap-2 bg-gray-50 dark:bg-gray-800/60 rounded-xl p-2.5">
                                <div class="flex items-center gap-2 min-w-0">
                                    <img v-if="acc.bank?.logo" :src="acc.bank.logo" :alt="acc.bank.short" class="w-7 h-7 rounded-lg object-contain bg-white shrink-0" />
                                    <div class="min-w-0">
                                        <p class="text-xs font-semibold text-gray-800 dark:text-gray-100 truncate">{{ acc.bank?.name || '—' }} ({{ kindLabel(acc.kind) }})</p>
                                        <p dir="ltr" class="font-anjoman text-xs font-bold text-gray-700 dark:text-gray-200 truncate">{{ acc.formatted || acc.number }}</p>
                                    </div>
                                </div>
                                <button type="button" @click="copyNumber(acc.number)" class="p-1.5 rounded-lg bg-white dark:bg-gray-900 text-gray-500">
                                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <rect x="9" y="9" width="13" height="13" rx="2" />
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                    </svg>
                                </button>
                            </div>

                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <span class="text-[11px] text-gray-500">صاحب حساب: <b class="text-gray-800 dark:text-gray-200">{{ acc.owner_name }}</b></span>
                                <div class="flex flex-wrap items-center gap-1.5">
                                    <button v-can="'bank_accounts.update_all'" type="button" @click="toggleVerify(acc)" class="h-7 px-2.5 rounded-lg text-[11px] font-semibold bg-emerald-500 text-white">
                                        {{ acc.is_verified ? 'لغو تایید' : 'تایید' }}
                                    </button>
                                    <button v-can="'bank_accounts.update_all'" type="button" @click="openEditModal(acc)" class="h-7 px-2.5 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                        ویرایش
                                    </button>
                                    <button v-can="'bank_accounts.delete_all'" type="button" @click="removeAccount(acc)" class="h-7 px-2.5 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-300">
                                        حذف
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div v-if="pagination.last_page > 1" class="p-4 border-t border-gray-100 dark:border-gray-800 flex justify-center">
                        <PaginationComponent dir="ltr" :pagination="pagination" @updatePage="onPageChange" />
                    </div>
                </div>
            </template>

            <!-- TAB 2: Admin / Teacher Settlements & Account Corrections -->
            <template v-else>
                <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 p-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="flex flex-1 flex-wrap items-center gap-2.5">
                        <input
                            v-model="settlementSearch"
                            type="text"
                            class="form-input sm:max-w-xs"
                            placeholder="جستجوی نام مدیر/مدرس، شماره شبا یا کد پیگیری..."
                            @input="debouncedFetchSettlements"
                        />
                        <AdminFilterSelect v-model="settlementStatus" label="وضعیت" :options="settlementStatusOptions" @update:modelValue="fetchSettlements" />
                    </div>
                    <router-link
                        :to="{ name: 'admin-settlements' }"
                        class="inline-flex items-center justify-center h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-gray-950 text-xs font-bold shrink-0"
                    >
                        مدیریت کامل تسویه‌حساب‌ها
                    </router-link>
                </div>

                <div
                    v-if="!loading && settlements.length === 0"
                    class="bg-white dark:bg-gray-900 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 p-10 text-center"
                >
                    <p class="text-sm font-bold text-gray-700 dark:text-gray-200">درخواست تسویه یا اصلاح حسابی یافت نشد</p>
                </div>

                <div v-else class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 shadow-sm overflow-hidden">
                    <div class="overflow-x-auto">
                        <table class="w-full text-right text-xs">
                            <thead class="bg-gray-50/90 dark:bg-gray-800/70 text-gray-500 dark:text-gray-400 border-b border-gray-200/80 dark:border-gray-800">
                                <tr>
                                    <th class="py-3 px-4 font-semibold">کاربر / مدرس</th>
                                    <th class="py-3 px-3 font-semibold">مبلغ</th>
                                    <th class="py-3 px-3 font-semibold">مقصد واریز (شبا/بانک)</th>
                                    <th class="py-3 px-3 font-semibold">وضعیت</th>
                                    <th class="py-3 px-3 font-semibold">تاریخ</th>
                                    <th class="py-3 px-4 font-semibold text-left">عملیات</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
                                <tr v-for="s in settlements" :key="s.id" class="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                                    <td class="py-3 px-4 font-bold text-gray-900 dark:text-white">
                                        {{ s.teacher?.name || s.teacher?.username || s.user?.full_name || '—' }}
                                    </td>
                                    <td class="py-3 px-3 font-anjoman font-bold text-gray-800 dark:text-gray-100">
                                        {{ formatNumber(s.amount || s.net_amount) }} تومان
                                    </td>
                                    <td class="py-3 px-3">
                                        <span dir="ltr" class="font-mono text-[11px] text-gray-600 dark:text-gray-300">
                                            {{ s.payout_target || s.bank_account?.formatted || '—' }}
                                        </span>
                                    </td>
                                    <td class="py-3 px-3">
                                        <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                                            {{ s.status_label || s.status }}
                                        </span>
                                    </td>
                                    <td class="py-3 px-3 text-gray-500">
                                        {{ s.created_at ? new Date(s.created_at).toLocaleDateString('fa-IR') : '—' }}
                                    </td>
                                    <td class="py-3 px-4 text-left">
                                        <button
                                            v-if="s.teacher?.id || s.user_id"
                                            type="button"
                                            @click="filterByUser(s.teacher?.id || s.user_id)"
                                            class="h-7 px-2.5 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300"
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
            :initialHeight="0.82"
            :maxHeight="0.95"
            :minHeight="0.55"
            :panelClass="'bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 rounded-t-3xl lg:rounded-b-3xl lg:w-[34rem] shadow-2xl'"
            :contentClass="'px-4 pb-5 overflow-auto custom-scrollbar hover-scrollbar'"
            :backdropClass="'bg-black/50 backdrop-blur-sm'"
        >
            <div class="space-y-4 pt-2">
                <div class="flex items-center justify-between">
                    <h3 class="text-sm font-bold text-gray-900 dark:text-white">
                        {{ editingAccount ? 'ویرایش حساب بانکی کاربر' : 'افزودن حساب بانکی برای کاربر' }}
                    </h3>
                </div>

                <!-- User Picker (Create mode only) -->
                <div v-if="!editingAccount" class="relative">
                    <label class="field-label">انتخاب کاربر *</label>
                    <div v-if="selectedUser" class="flex items-center justify-between gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-2.5">
                        <div class="min-w-0">
                            <p class="text-xs font-bold text-gray-900 dark:text-white truncate">
                                {{ selectedUser.first_name }} {{ selectedUser.last_name }} (@{{ selectedUser.username }})
                            </p>
                            <p class="text-[11px] text-gray-500 font-mono" dir="ltr">{{ selectedUser.mobile || selectedUser.email }}</p>
                        </div>
                        <button type="button" @click="selectedUser = null; form.user_id = null" class="text-xs text-rose-600 font-semibold">تغییر</button>
                    </div>
                    <template v-else>
                        <input
                            v-model="userQuery"
                            type="text"
                            class="form-input"
                            placeholder="نام، نام کاربری یا موبایل کاربر را جستجو کنید..."
                            @input="debouncedSearchUsers"
                        />
                        <div v-if="userResults.length > 0" class="mt-1 max-h-44 overflow-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
                            <button
                                v-for="u in userResults"
                                :key="u.id"
                                type="button"
                                @click="pickUser(u)"
                                class="w-full text-right px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-between gap-2"
                            >
                                <span class="font-semibold text-gray-900 dark:text-white">{{ u.first_name }} {{ u.last_name }} (@{{ u.username }})</span>
                                <span dir="ltr" class="text-[11px] text-gray-500 font-mono">{{ u.mobile || u.email }}</span>
                            </button>
                        </div>
                    </template>
                </div>

                <!-- Kind Tabs -->
                <div class="grid grid-cols-3 gap-2">
                    <button
                        v-for="item in kinds"
                        :key="item.value"
                        type="button"
                        class="h-9 rounded-xl text-xs font-semibold transition-colors"
                        :class="form.kind === item.value ? 'bg-amber-400 text-gray-950' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'"
                        @click="setKind(item.value)"
                    >
                        {{ item.label }}
                    </button>
                </div>

                <!-- Number + Live Bank Detection -->
                <div>
                    <label class="field-label">{{ numberLabel }}</label>
                    <input
                        v-model="form.number"
                        type="text"
                        class="form-input font-anjoman"
                        dir="ltr"
                        :placeholder="numberPlaceholder"
                        @input="inspectNumber"
                    />
                    <div v-if="inspectResult?.bank" class="mt-2 flex items-center gap-2 text-xs text-gray-700 dark:text-gray-200">
                        <img :src="inspectResult.bank.logo" :alt="inspectResult.bank.short" class="w-7 h-7 object-contain bg-white rounded-lg shadow-sm" />
                        <span class="font-semibold">{{ inspectResult.bank.name }}</span>
                    </div>
                </div>

                <!-- Bank Picker for Account Kind -->
                <div v-if="form.kind === 'account'" class="relative">
                    <label class="field-label">بانک</label>
                    <button type="button" class="form-input flex items-center gap-2 text-right" @click="bankOpen = !bankOpen">
                        <img v-if="selectedBank?.logo" :src="selectedBank.logo" :alt="selectedBank.short" class="w-6 h-6 object-contain rounded" />
                        <span class="truncate">{{ selectedBank?.name || 'انتخاب بانک' }}</span>
                    </button>
                    <div v-if="bankOpen" class="mt-1 w-full rounded-2xl bg-white dark:bg-gray-800 shadow-xl ring-1 ring-black/10 p-2 max-h-56 overflow-auto space-y-1">
                        <button
                            v-for="b in banks"
                            :key="b.code"
                            type="button"
                            class="w-full flex items-center gap-2 rounded-xl px-2 py-1.5 text-xs text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700"
                            @click="form.bank_code = b.code; bankOpen = false; inspectNumber()"
                        >
                            <img :src="b.logo" :alt="b.short" class="w-6 h-6 object-contain rounded bg-white" />
                            <span>{{ b.name }}</span>
                        </button>
                    </div>
                </div>

                <div>
                    <label class="field-label">نام صاحب حساب *</label>
                    <input v-model="form.owner_name" type="text" class="form-input" placeholder="نام و نام خانوادگی مطابق کارت/شبا" />
                </div>

                <div class="flex flex-wrap items-center gap-5 pt-1">
                    <label class="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
                        <input v-model="form.is_verified" type="checkbox" class="rounded border-gray-300 text-emerald-500 focus:ring-emerald-400" />
                        تاییدشده
                    </label>
                    <label class="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
                        <input v-model="form.is_default" type="checkbox" class="rounded border-gray-300 text-amber-500 focus:ring-amber-400" />
                        حساب پیش‌فرض کاربر
                    </label>
                </div>

                <div class="flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                    <button type="button" @click="sheetOpen = false" class="h-10 px-4 rounded-xl bg-gray-100 dark:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-200">
                        انصراف
                    </button>
                    <button
                        type="button"
                        :disabled="saving"
                        @click="saveAccount"
                        class="h-10 px-6 rounded-xl bg-amber-400 hover:bg-amber-500 text-gray-950 text-xs font-bold disabled:opacity-60"
                    >
                        {{ saving ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}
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
import AdminFilterSelect from "@/views/components/admin/AdminFilterSelect.vue";
import AdminReportStatCard from "@/views/components/admin/report/AdminReportStatCard.vue";
import { BTN_SECONDARY } from "@/views/components/admin/adminFormStepperMixin.js";
import axiosInstance from "@/store/axiosInstance";
import debounce from "lodash/debounce";
import { toast } from "vue3-toastify";

export default {
    components: {
        AdminMasterPage,
        LoadingComponent,
        PaginationComponent,
        BottomSheetDrawer,
        AdminFilterSelect,
        AdminReportStatCard,
    },
    data() {
        return {
            BTN_SECONDARY,
            activeTab: "accounts",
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
    },
    mounted() {
        document.title = "مدیریت حساب‌های بانکی و شبا";
        this.fetchAccounts();
    },
    methods: {
        formatNumber(n) {
            return n == null ? "—" : Number(n).toLocaleString("fa-IR");
        },
        kindLabel(k) {
            if (k === "sheba") return "شبا";
            if (k === "card") return "کارت";
            return "حساب";
        },
        kindBadgeClass(k) {
            if (k === "sheba") return "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300";
            if (k === "card") return "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300";
            return "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300";
        },
        switchTab(tab) {
            this.activeTab = tab;
            if (tab === "settlements" && this.settlements.length === 0) {
                this.fetchSettlements();
            }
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
            this.inspectResult = acc.bank ? { bank: acc.bank } : null;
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
        async inspectNumber() {
            if (!this.form.number) {
                this.inspectResult = null;
                return;
            }
            try {
                const { data } = await axiosInstance.post("/admin/bank-accounts/inspect", {
                    kind: this.form.kind,
                    number: this.form.number,
                    bank_code: this.form.bank_code || undefined,
                });
                this.inspectResult = data.result;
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
        async removeAccount(acc) {
            try {
                const { data } = await axiosInstance.delete(`/admin/bank-accounts/manage/${acc.id}`);
                toast.success(data.message || "حساب حذف شد.", { theme: "colored" });
                this.fetchAccounts();
            } catch (e) {
                toast.error(e?.response?.data?.message || "خطا در حذف حساب", { theme: "colored" });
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
