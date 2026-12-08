<template>
  <AdminMasterPage>
    <template #breadcrumb-actions>
      <button
        v-if="canExport"
        type="button"
        @click="exportReport"
        :disabled="exporting || loading"
        class="shrink-0 group h-9 select-none rounded-lg bg-white px-3 text-sm font-semibold leading-8 text-gray-800 shadow-[0_-3px_0_0px_#d4d4d5_inset,0_0_0_1px_#f4f4f8_inset,0_0.5px_0_1.5px_#fff_inset] hover:bg-zinc-100 disabled:opacity-60 dark:bg-gray-900 dark:text-white dark:shadow-none dark:border dark:border-gray-700"
      >
        <span class="flex items-center gap-1.5">
          {{ exporting ? 'در حال خروجی...' : 'خروجی اکسل' }}
        </span>
      </button>
      <button
        type="button"
        @click="refreshAll"
        :disabled="refreshing || loading"
        class="shrink-0 group h-9 select-none rounded-lg bg-amber-400 px-3 text-sm font-semibold leading-8 text-gray-900 shadow-[0_-3px_0_0px_#d4a017_inset,0_0_0_1px_#f5d76e_inset] hover:bg-amber-300 disabled:opacity-60"
      >
        <span class="flex items-center gap-1.5">
          {{ refreshing ? 'در حال به‌روزرسانی...' : 'به‌روزرسانی آمار' }}
        </span>
      </button>
    </template>

    <div class="min-w-0 space-y-5">
      <!-- Period & Quick Presets -->
      <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 p-3.5 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-semibold text-gray-700 dark:text-gray-300">بازه زمانی:</span>
            <button
              v-for="preset in datePresets"
              :key="preset.slug"
              type="button"
              @click="applyPreset(preset)"
              class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer"
              :class="activePreset === preset.slug
                ? 'bg-amber-400 text-gray-900 shadow-sm'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-700'"
            >
              {{ preset.title }}
            </button>
          </div>
          <span
            v-if="periodBadgeText"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-400/15 text-amber-800 dark:text-amber-300 border border-amber-400/30"
          >
            {{ periodBadgeText }}
          </span>
        </div>
      </div>

      <!-- Filters Card -->
      <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 p-4 shadow-sm space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label class="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">از تاریخ</label>
            <input
              v-model="filters.dateFrom"
              type="date"
              @change="onManualDateChange"
              class="w-full h-9 px-3 text-xs rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-white border border-gray-200/70 dark:border-gray-700 outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">تا تاریخ</label>
            <input
              v-model="filters.dateTo"
              type="date"
              @change="onManualDateChange"
              class="w-full h-9 px-3 text-xs rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-white border border-gray-200/70 dark:border-gray-700 outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <div class="lg:col-span-2">
            <label class="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">فیلتر کاربر (جستجو و انتخاب نفر)</label>
            <AsyncSearchSelect
              :model-value="selectedUserList"
              search-api="/admin/messenger/reports/users"
              option-label="title"
              option-value="id"
              :mapper="mapSearchUser"
              :close-on-select="true"
              :hide-selected-chips="true"
              placeholder="نام، یوزرنیم، موبایل یا آیدی کاربر..."
              input-class="w-full h-9 px-3 text-xs rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-white border border-gray-200/70 dark:border-gray-700 outline-none focus:ring-2 focus:ring-amber-400"
              @update:modelValue="onUserPicked"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">نوع تماس</label>
            <select
              v-model="filters.callType"
              @change="applyFilters"
              class="w-full h-9 px-3 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-white border border-gray-200/70 dark:border-gray-700 outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value="all">همه (صوتی و تصویری)</option>
              <option value="audio">فقط صوتی</option>
              <option value="video">فقط تصویری</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">وضعیت تماس</label>
            <select
              v-model="filters.callStatus"
              @change="applyFilters"
              class="w-full h-9 px-3 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-white border border-gray-200/70 dark:border-gray-700 outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="ended">برقرار شده</option>
              <option value="missed">بی‌پاسخ</option>
              <option value="rejected">رد شده</option>
              <option value="cancelled">لغو شده</option>
              <option value="failed">ناموفق</option>
            </select>
          </div>
        </div>

        <!-- Selected User Spotlight -->
        <div
          v-if="overview?.selected_user"
          class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/70 bg-amber-50/70 dark:border-amber-700/50 dark:bg-amber-950/30 px-4 py-3"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-full bg-amber-400 text-gray-900 font-bold text-sm flex items-center justify-center shrink-0">
              {{ userInitials(overview.selected_user) }}
            </div>
            <div class="min-w-0">
              <div class="text-sm font-bold text-gray-900 dark:text-white truncate">
                گزارش اختصاصی: {{ overview.selected_user.name }}
                <span v-if="overview.selected_user.username" class="text-xs font-normal text-gray-500 dark:text-gray-400 ms-1" dir="ltr">
                  @{{ overview.selected_user.username }}
                </span>
              </div>
              <p class="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                تمام آمار پیام‌ها، گفتگوها، تماس‌های ورودی و خروجی و تاریخچه زیر فقط مربوط به این کاربر است.
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <select
              v-model="filters.direction"
              @change="applyFilters"
              class="h-8 px-2.5 text-xs font-semibold rounded-lg bg-white dark:bg-gray-900 border border-amber-300 dark:border-amber-700 text-gray-800 dark:text-gray-100 outline-none"
            >
              <option value="all">تماس: ورودی و خروجی</option>
              <option value="outgoing">فقط تماس‌های خروجی</option>
              <option value="incoming">فقط تماس‌های ورودی</option>
            </select>
            <button
              type="button"
              @click="clearSelectedUser"
              class="h-8 px-3 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
            >
              بازگشت به گزارش کلی
            </button>
          </div>
        </div>
      </div>

      <div
        v-if="fetchError"
        class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
      >
        {{ fetchError }}
      </div>

      <!-- Loading -->
      <div v-if="loading && !overview" class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 py-20 text-center">
        <div class="inline-flex flex-col items-center gap-3">
          <div class="w-11 h-11 rounded-full border-4 border-amber-400/30 border-t-amber-400 animate-spin" />
          <p class="text-xs font-medium text-gray-500">در حال بارگذاری گزارش پیام‌رسان و تماس‌ها...</p>
        </div>
      </div>

      <template v-else-if="overview">
        <!-- Main KPI Summary Row -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-3">
          <AdminReportStatCard
            icon="message"
            title="کل پیام‌ها"
            :value="formatNumber(overview.messages.total)"
            :subtitle="`متن: ${formatNumber(overview.messages.text)} • رسانه: ${formatNumber(overview.messages.media)}`"
            accent="blue"
            :trend="overview.comparison?.messages_total"
          />
          <AdminReportStatCard
            icon="users"
            title="گفتگوهای فعال"
            :value="formatNumber(overview.conversations.total)"
            :subtitle="`خصوصی ${formatNumber(overview.conversations.private)} • گروه ${formatNumber(overview.conversations.group)} • کانال ${formatNumber(overview.conversations.channel)}`"
            accent="violet"
          />
          <AdminReportStatCard
            icon="activity"
            title="کل تماس‌ها"
            :value="formatNumber(overview.calls.total_calls)"
            :subtitle="`برقرار شده: ${formatNumber(overview.calls.ended_calls)} (${formatDecimal(overview.calls.answer_rate)}٪)`"
            accent="emerald"
            :trend="overview.comparison?.calls_total"
          />
          <AdminReportStatCard
            icon="play"
            title="تماس صوتی / تصویری"
            :value="`${formatNumber(overview.calls.audio_calls)} / ${formatNumber(overview.calls.video_calls)}`"
            :subtitle="`صوتی ${formatNumber(overview.calls.audio_calls)} • تصویری ${formatNumber(overview.calls.video_calls)}`"
            accent="cyan"
            :trend="overview.comparison?.video_calls"
          />
          <AdminReportStatCard
            icon="clock"
            title="میانگین مدت تماس"
            :value="formatDuration(overview.calls.avg_duration_seconds)"
            :subtitle="`مجموع: ${formatDurationLong(overview.calls.total_duration_seconds)} • بیشینه: ${formatDuration(overview.calls.max_duration_seconds)}`"
            accent="amber"
            :trend="overview.comparison?.avg_duration_seconds"
          />
          <AdminReportStatCard
            icon="users"
            title="کاربران فعال مسنجر"
            :value="formatNumber(overview.users.total_active)"
            :subtitle="`پیام‌دهنده ${formatNumber(overview.users.active_senders)} • تماس ${formatNumber(overview.users.active_call_users)}`"
            accent="rose"
          />
        </div>

        <!-- Secondary Breakdown Cards -->
        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <div class="rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700/80 px-3.5 py-2.5">
            <p class="text-[11px] text-gray-500">میانگین مکالمه صوتی</p>
            <p class="text-base font-bold text-gray-900 dark:text-white mt-0.5 tabular-nums">{{ formatDuration(overview.calls.avg_audio_duration_seconds) }}</p>
            <p class="text-[10px] text-gray-400">مجموع: {{ formatDurationLong(overview.calls.total_audio_duration_seconds) }}</p>
          </div>
          <div class="rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700/80 px-3.5 py-2.5">
            <p class="text-[11px] text-gray-500">میانگین مکالمه تصویری</p>
            <p class="text-base font-bold text-gray-900 dark:text-white mt-0.5 tabular-nums">{{ formatDuration(overview.calls.avg_video_duration_seconds) }}</p>
            <p class="text-[10px] text-gray-400">مجموع: {{ formatDurationLong(overview.calls.total_video_duration_seconds) }}</p>
          </div>
          <div class="rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700/80 px-3.5 py-2.5">
            <p class="text-[11px] text-emerald-600 dark:text-emerald-400">تماس‌های پاسخ‌داده‌شده</p>
            <p class="text-base font-bold text-gray-900 dark:text-white mt-0.5 tabular-nums">{{ formatNumber(overview.calls.ended_calls) }}</p>
            <p class="text-[10px] text-gray-400">{{ formatDecimal(overview.calls.answer_rate) }}٪ موفقیت</p>
          </div>
          <div class="rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700/80 px-3.5 py-2.5">
            <p class="text-[11px] text-amber-600 dark:text-amber-400">تماس‌های بی‌پاسخ</p>
            <p class="text-base font-bold text-gray-900 dark:text-white mt-0.5 tabular-nums">{{ formatNumber(overview.calls.missed_calls) }}</p>
            <p class="text-[10px] text-gray-400">بدون پاسخ در زمان زنگ</p>
          </div>
          <div class="rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700/80 px-3.5 py-2.5">
            <p class="text-[11px] text-rose-600 dark:text-rose-400">رد شده</p>
            <p class="text-base font-bold text-gray-900 dark:text-white mt-0.5 tabular-nums">{{ formatNumber(overview.calls.rejected_calls) }}</p>
            <p class="text-[10px] text-gray-400">لغو شده: {{ formatNumber(overview.calls.cancelled_calls) }}</p>
          </div>
          <div class="rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-700/80 px-3.5 py-2.5">
            <p class="text-[11px] text-gray-500">گفتگوهای پیام‌دار</p>
            <p class="text-base font-bold text-gray-900 dark:text-white mt-0.5 tabular-nums">{{ formatNumber(overview.messages.active_conversations) }}</p>
            <p class="text-[10px] text-gray-400">رویداد سیستمی: {{ formatNumber(overview.messages.system) }}</p>
          </div>
        </div>

        <!-- Per-user Incoming vs Outgoing Split -->
        <div v-if="overview.selected_user && overview.calls.outgoing && overview.calls.incoming" class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-emerald-200/70 dark:border-emerald-800/40 p-4 shadow-sm">
            <div class="flex items-center justify-between mb-3">
              <h4 class="text-sm font-bold text-gray-900 dark:text-white">تماس‌های خروجی کاربر (تماس‌گیرنده)</h4>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                {{ formatNumber(overview.calls.outgoing.total_calls) }} تماس
              </span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div class="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p class="text-gray-500">صوتی / تصویری</p>
                <p class="font-bold text-gray-900 dark:text-white mt-1">{{ formatNumber(overview.calls.outgoing.audio_calls) }} / {{ formatNumber(overview.calls.outgoing.video_calls) }}</p>
              </div>
              <div class="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p class="text-gray-500">برقرار شده</p>
                <p class="font-bold text-emerald-600 mt-1">{{ formatNumber(overview.calls.outgoing.ended_calls) }}</p>
              </div>
              <div class="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p class="text-gray-500">میانگین مدت</p>
                <p class="font-bold text-gray-900 dark:text-white mt-1 tabular-nums">{{ formatDuration(overview.calls.outgoing.avg_duration_seconds) }}</p>
              </div>
              <div class="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p class="text-gray-500">کل مکالمه</p>
                <p class="font-bold text-gray-900 dark:text-white mt-1 tabular-nums">{{ formatDurationLong(overview.calls.outgoing.total_duration_seconds) }}</p>
              </div>
            </div>
          </div>

          <div class="bg-white dark:bg-gray-900 rounded-2xl border border-blue-200/70 dark:border-blue-800/40 p-4 shadow-sm">
            <div class="flex items-center justify-between mb-3">
              <h4 class="text-sm font-bold text-gray-900 dark:text-white">تماس‌های ورودی کاربر (دریافت‌کننده)</h4>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                {{ formatNumber(overview.calls.incoming.total_calls) }} تماس
              </span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div class="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p class="text-gray-500">صوتی / تصویری</p>
                <p class="font-bold text-gray-900 dark:text-white mt-1">{{ formatNumber(overview.calls.incoming.audio_calls) }} / {{ formatNumber(overview.calls.incoming.video_calls) }}</p>
              </div>
              <div class="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p class="text-gray-500">پاسخ / بی‌پاسخ</p>
                <p class="font-bold text-gray-900 dark:text-white mt-1">{{ formatNumber(overview.calls.incoming.ended_calls) }} / {{ formatNumber(overview.calls.incoming.missed_calls) }}</p>
              </div>
              <div class="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p class="text-gray-500">میانگین مدت</p>
                <p class="font-bold text-gray-900 dark:text-white mt-1 tabular-nums">{{ formatDuration(overview.calls.incoming.avg_duration_seconds) }}</p>
              </div>
              <div class="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-2.5">
                <p class="text-gray-500">رد شده</p>
                <p class="font-bold text-rose-600 mt-1">{{ formatNumber(overview.calls.incoming.rejected_calls) }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- View Section Tabs -->
        <div class="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 p-3 md:p-4 shadow-sm space-y-5">
          <div class="flex flex-wrap items-center gap-1.5 p-1.5 bg-gray-100/80 dark:bg-gray-800/80 rounded-xl">
            <button
              v-for="tab in viewTabs"
              :key="tab.id"
              type="button"
              @click="activeTab = tab.id"
              class="px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer"
              :class="activeTab === tab.id
                ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'"
            >
              {{ tab.label }}
            </button>
          </div>

          <!-- TAB 1: CHARTS & SUMMARY -->
          <div v-if="activeTab === 'charts'" class="space-y-5">
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <AdminReportChartCard class="lg:col-span-2" title="روند روزانه پیام‌ها و تماس‌ها" subtitle="مقایسه حجم پیام‌ها با تماس‌های صوتی و تصویری">
                <ComparisonLineChart
                  v-if="dailyTrendChart.labels.length"
                  class="h-72"
                  :labels="dailyTrendChart.labels"
                  :datasets="dailyTrendChart.datasets"
                />
                <p v-else class="py-16 text-center text-xs text-gray-400">داده‌ای در این بازه ثبت نشده است.</p>
              </AdminReportChartCard>

              <AdminReportChartCard title="وضعیت تماس‌ها" subtitle="سهم تماس‌های موفق، بی‌پاسخ، رد و لغو شده">
                <DoughnutChart
                  v-if="callStatusMix.data.length"
                  class="h-72"
                  chart-id="messenger-call-status-donut"
                  :raw-data="callStatusMix"
                  legend-position="bottom"
                />
                <p v-else class="py-16 text-center text-xs text-gray-400">هنوز تماسی ثبت نشده است.</p>
              </AdminReportChartCard>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <AdminReportChartCard title="تفکیک تماس صوتی و تصویری" subtitle="تعداد کل تماس‌ها بر اساس نوع">
                <DoughnutChart
                  v-if="callTypeMix.data.length"
                  class="h-64"
                  chart-id="messenger-call-type-donut"
                  :raw-data="callTypeMix"
                  legend-position="bottom"
                />
                <p v-else class="py-16 text-center text-xs text-gray-400">داده‌ای نیست.</p>
              </AdminReportChartCard>

              <AdminReportChartCard class="lg:col-span-2" title="توزیع نوع پیام‌ها" subtitle="پیام‌های متنی، عکس، ویدئو، ویس، فایل و استیکر">
                <AdminBarChart
                  v-if="messageTypesChart.labels.length"
                  class="h-64"
                  :raw-data="messageTypesChart"
                  bar-color="rgba(59, 130, 246, 0.85)"
                  hover-color="rgba(59, 130, 246, 1)"
                />
                <p v-else class="py-16 text-center text-xs text-gray-400">پیامی در این بازه ارسال نشده است.</p>
              </AdminReportChartCard>
            </div>
          </div>

          <!-- TAB 2: LEADERBOARDS -->
          <div v-else-if="activeTab === 'leaderboard'" class="space-y-6">
            <div class="flex flex-wrap items-center gap-2">
              <button
                v-for="board in leaderboardModes"
                :key="board.id"
                type="button"
                @click="leaderboardTab = board.id"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
                :class="leaderboardTab === board.id
                  ? 'bg-gray-900 text-white dark:bg-amber-400 dark:text-gray-900'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'"
              >
                {{ board.label }}
              </button>
            </div>

            <!-- Most active message users -->
            <div v-if="leaderboardTab === 'messages'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <AdminReportChartCard title="نمودار پرمصرف‌ترین کاربران مسنجر" subtitle="رتبه‌بندی بر اساس تعداد پیام ارسالی">
                <AdminBarChart
                  v-if="topMessageBarData.labels.length"
                  class="h-80"
                  :raw-data="topMessageBarData"
                  :horizontal="true"
                  bar-color="rgba(59, 130, 246, 0.85)"
                />
                <p v-else class="py-16 text-center text-xs text-gray-400">داده‌ای موجود نیست.</p>
              </AdminReportChartCard>

              <AdminReportChartCard class="lg:col-span-2" title="فهرست پرمصرف‌ترین کاربران پیام‌رسان" subtitle="برای مشاهده گزارش کامل هر کاربر روی نامش کلیک کنید">
                <div v-if="overview.top_message_users?.length" class="overflow-x-auto">
                  <table class="min-w-full text-xs">
                    <thead>
                      <tr class="text-gray-500 border-b border-gray-100 dark:border-gray-800">
                        <th class="py-2 px-2 text-start">#</th>
                        <th class="py-2 px-2 text-start">کاربر</th>
                        <th class="py-2 px-2 text-start">پیام ارسالی</th>
                        <th class="py-2 px-2 text-start">رسانه‌ها</th>
                        <th class="py-2 px-2 text-start">گفتگوهای فعال</th>
                        <th class="py-2 px-2 text-start">آخرین فعالیت</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="(row, idx) in overview.top_message_users"
                        :key="'msg-u-' + row.user_id"
                        class="border-b border-gray-50 dark:border-gray-800/60 hover:bg-amber-50/50 dark:hover:bg-gray-800/50 cursor-pointer"
                        @click="selectUser(row.user)"
                      >
                        <td class="py-2.5 px-2 text-gray-400">{{ idx + 1 }}</td>
                        <td class="py-2.5 px-2">
                          <div class="font-semibold text-gray-900 dark:text-white">{{ row.user?.name || ('#' + row.user_id) }}</div>
                          <div v-if="row.user?.username" class="text-[11px] text-gray-400" dir="ltr">@{{ row.user.username }}</div>
                        </td>
                        <td class="py-2.5 px-2 font-bold text-blue-600 dark:text-blue-400">{{ formatNumber(row.messages_count) }}</td>
                        <td class="py-2.5 px-2 text-gray-700 dark:text-gray-300">{{ formatNumber(row.media_count) }}</td>
                        <td class="py-2.5 px-2 text-gray-700 dark:text-gray-300">{{ formatNumber(row.conversations_count) }}</td>
                        <td class="py-2.5 px-2 text-gray-500">{{ formatDateTime(row.last_message_at) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p v-else class="py-12 text-center text-xs text-gray-400">در این بازه پیامی ثبت نشده است.</p>
              </AdminReportChartCard>
            </div>

            <!-- Overall top call users -->
            <div v-else-if="leaderboardTab === 'calls'" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <AdminReportChartCard title="نمودار بیشترین تماس‌ها (کلی)" subtitle="مجموع تماس‌های ورودی و خروجی هر کاربر">
                <AdminBarChart
                  v-if="topCallBarData.labels.length"
                  class="h-80"
                  :raw-data="topCallBarData"
                  :horizontal="true"
                  bar-color="rgba(16, 185, 129, 0.85)"
                />
                <p v-else class="py-16 text-center text-xs text-gray-400">تماسی ثبت نشده است.</p>
              </AdminReportChartCard>

              <AdminReportChartCard class="lg:col-span-2" title="بیشترین تماس‌ها — کلی" subtitle="شامل تفکیک خروجی، ورودی، صوتی، تصویری و میانگین مکالمه">
                <div v-if="overview.top_call_users?.length" class="overflow-x-auto">
                  <table class="min-w-full text-xs">
                    <thead>
                      <tr class="text-gray-500 border-b border-gray-100 dark:border-gray-800">
                        <th class="py-2 px-2 text-start">#</th>
                        <th class="py-2 px-2 text-start">کاربر</th>
                        <th class="py-2 px-2 text-start">کل تماس</th>
                        <th class="py-2 px-2 text-start">خروجی</th>
                        <th class="py-2 px-2 text-start">ورودی</th>
                        <th class="py-2 px-2 text-start">صوتی / تصویری</th>
                        <th class="py-2 px-2 text-start">برقرار شده</th>
                        <th class="py-2 px-2 text-start">میانگین</th>
                        <th class="py-2 px-2 text-start">کل زمان</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="(row, idx) in overview.top_call_users"
                        :key="'call-u-' + row.user_id"
                        class="border-b border-gray-50 dark:border-gray-800/60 hover:bg-amber-50/50 dark:hover:bg-gray-800/50 cursor-pointer"
                        @click="selectUser(row.user)"
                      >
                        <td class="py-2.5 px-2 text-gray-400">{{ idx + 1 }}</td>
                        <td class="py-2.5 px-2">
                          <div class="font-semibold text-gray-900 dark:text-white">{{ row.user?.name || ('#' + row.user_id) }}</div>
                          <div v-if="row.user?.username" class="text-[11px] text-gray-400" dir="ltr">@{{ row.user.username }}</div>
                        </td>
                        <td class="py-2.5 px-2 font-bold text-emerald-600 dark:text-emerald-400">{{ formatNumber(row.total_calls) }}</td>
                        <td class="py-2.5 px-2">{{ formatNumber(row.outgoing_calls) }}</td>
                        <td class="py-2.5 px-2">{{ formatNumber(row.incoming_calls) }}</td>
                        <td class="py-2.5 px-2">{{ formatNumber(row.audio_calls) }} / {{ formatNumber(row.video_calls) }}</td>
                        <td class="py-2.5 px-2">{{ formatNumber(row.ended_calls) }}</td>
                        <td class="py-2.5 px-2 tabular-nums">{{ formatDuration(row.avg_duration_seconds) }}</td>
                        <td class="py-2.5 px-2 tabular-nums">{{ formatDurationLong(row.total_duration_seconds) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p v-else class="py-12 text-center text-xs text-gray-400">در این بازه تماسی ثبت نشده است.</p>
              </AdminReportChartCard>
            </div>

            <!-- Outgoing vs Incoming side by side -->
            <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <AdminReportChartCard title="بیشترین تماس‌های خروجی (تماس‌گیرندگان)" subtitle="کاربرانی که بیشترین تماس را برقرار کرده‌اند">
                <div v-if="overview.top_outgoing_users?.length" class="overflow-x-auto">
                  <table class="min-w-full text-xs">
                    <thead>
                      <tr class="text-gray-500 border-b border-gray-100 dark:border-gray-800">
                        <th class="py-2 px-2 text-start">#</th>
                        <th class="py-2 px-2 text-start">کاربر</th>
                        <th class="py-2 px-2 text-start">خروجی</th>
                        <th class="py-2 px-2 text-start">صوتی / تصویری</th>
                        <th class="py-2 px-2 text-start">موفق</th>
                        <th class="py-2 px-2 text-start">میانگین</th>
                        <th class="py-2 px-2 text-start">کل مکالمه</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="(row, idx) in overview.top_outgoing_users"
                        :key="'out-u-' + row.user_id"
                        class="border-b border-gray-50 dark:border-gray-800/60 hover:bg-amber-50/50 dark:hover:bg-gray-800/50 cursor-pointer"
                        @click="selectUser(row.user)"
                      >
                        <td class="py-2.5 px-2 text-gray-400">{{ idx + 1 }}</td>
                        <td class="py-2.5 px-2 font-semibold text-gray-900 dark:text-white">{{ row.user?.name || ('#' + row.user_id) }}</td>
                        <td class="py-2.5 px-2 font-bold text-emerald-600">{{ formatNumber(row.outgoing_calls) }}</td>
                        <td class="py-2.5 px-2">{{ formatNumber(row.outgoing_audio_calls) }} / {{ formatNumber(row.outgoing_video_calls) }}</td>
                        <td class="py-2.5 px-2">{{ formatNumber(row.outgoing_ended_calls) }}</td>
                        <td class="py-2.5 px-2 tabular-nums">{{ formatDuration(row.outgoing_avg_duration_seconds) }}</td>
                        <td class="py-2.5 px-2 tabular-nums">{{ formatDurationLong(row.outgoing_duration_seconds) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p v-else class="py-12 text-center text-xs text-gray-400">داده‌ای نیست.</p>
              </AdminReportChartCard>

              <AdminReportChartCard title="بیشترین تماس‌های ورودی (دریافت‌کنندگان)" subtitle="کاربرانی که بیشترین تماس را دریافت کرده‌اند">
                <div v-if="overview.top_incoming_users?.length" class="overflow-x-auto">
                  <table class="min-w-full text-xs">
                    <thead>
                      <tr class="text-gray-500 border-b border-gray-100 dark:border-gray-800">
                        <th class="py-2 px-2 text-start">#</th>
                        <th class="py-2 px-2 text-start">کاربر</th>
                        <th class="py-2 px-2 text-start">ورودی</th>
                        <th class="py-2 px-2 text-start">صوتی / تصویری</th>
                        <th class="py-2 px-2 text-start">پاسخ / بی‌پاسخ</th>
                        <th class="py-2 px-2 text-start">رد شده</th>
                        <th class="py-2 px-2 text-start">کل مکالمه</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="(row, idx) in overview.top_incoming_users"
                        :key="'in-u-' + row.user_id"
                        class="border-b border-gray-50 dark:border-gray-800/60 hover:bg-amber-50/50 dark:hover:bg-gray-800/50 cursor-pointer"
                        @click="selectUser(row.user)"
                      >
                        <td class="py-2.5 px-2 text-gray-400">{{ idx + 1 }}</td>
                        <td class="py-2.5 px-2 font-semibold text-gray-900 dark:text-white">{{ row.user?.name || ('#' + row.user_id) }}</td>
                        <td class="py-2.5 px-2 font-bold text-blue-600">{{ formatNumber(row.incoming_calls) }}</td>
                        <td class="py-2.5 px-2">{{ formatNumber(row.incoming_audio_calls) }} / {{ formatNumber(row.incoming_video_calls) }}</td>
                        <td class="py-2.5 px-2">{{ formatNumber(row.incoming_ended_calls) }} / {{ formatNumber(row.incoming_missed_calls) }}</td>
                        <td class="py-2.5 px-2 text-rose-600">{{ formatNumber(row.incoming_rejected_calls) }}</td>
                        <td class="py-2.5 px-2 tabular-nums">{{ formatDurationLong(row.incoming_duration_seconds) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p v-else class="py-12 text-center text-xs text-gray-400">داده‌ای نیست.</p>
              </AdminReportChartCard>
            </div>
          </div>

          <!-- TAB 3: PAGINATED CALL LOGS -->
          <div v-else class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <input
                v-model="callSearch"
                type="search"
                placeholder="جستجوی نام یا یوزرنیم تماس‌گیرنده / گیرنده..."
                @input="onCallSearchInput"
                class="w-full sm:max-w-xs h-9 px-3 text-xs rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-white border border-gray-200/70 dark:border-gray-700 outline-none focus:ring-2 focus:ring-amber-400"
              />
              <select
                v-model="callSort"
                @change="fetchCalls(1)"
                class="h-9 px-3 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-white border border-gray-200/70 dark:border-gray-700 outline-none"
              >
                <option value="newest">مرتب‌سازی: جدیدترین</option>
                <option value="oldest">قدیمی‌ترین</option>
                <option value="longest">طولانی‌ترین مکالمه</option>
              </select>
            </div>

            <div v-if="callsLoading" class="py-12 text-center text-xs text-gray-500">در حال بارگذاری تاریخچه تماس‌ها...</div>
            <div v-else-if="!calls.length" class="py-12 text-center text-xs text-gray-400">تماسی با این فیلترها یافت نشد.</div>
            <div v-else class="overflow-x-auto">
              <table class="min-w-full text-xs">
                <thead>
                  <tr class="text-gray-500 border-b border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50">
                    <th class="py-2.5 px-3 text-start">تماس‌گیرنده (خروجی)</th>
                    <th class="py-2.5 px-3 text-start">دریافت‌کننده (ورودی)</th>
                    <th class="py-2.5 px-3 text-start">نوع</th>
                    <th class="py-2.5 px-3 text-start">وضعیت</th>
                    <th class="py-2.5 px-3 text-start">مدت</th>
                    <th class="py-2.5 px-3 text-start">زمان شروع</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in calls"
                    :key="row.call_uuid"
                    class="border-b border-gray-100 dark:border-gray-800/60 hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                  >
                    <td class="py-2.5 px-3">
                      <button
                        v-if="row.caller"
                        type="button"
                        class="text-start font-semibold text-gray-900 dark:text-white hover:text-amber-600 cursor-pointer"
                        @click="selectUser(row.caller)"
                      >
                        {{ row.caller.name }}
                        <span v-if="row.caller.username" class="block text-[10px] font-normal text-gray-400" dir="ltr">@{{ row.caller.username }}</span>
                      </button>
                      <span v-else class="text-gray-400">—</span>
                    </td>
                    <td class="py-2.5 px-3">
                      <button
                        v-if="row.callee"
                        type="button"
                        class="text-start font-semibold text-gray-900 dark:text-white hover:text-amber-600 cursor-pointer"
                        @click="selectUser(row.callee)"
                      >
                        {{ row.callee.name }}
                        <span v-if="row.callee.username" class="block text-[10px] font-normal text-gray-400" dir="ltr">@{{ row.callee.username }}</span>
                      </button>
                      <span v-else class="text-gray-400">—</span>
                    </td>
                    <td class="py-2.5 px-3">
                      <span
                        class="px-2 py-0.5 rounded-md font-semibold"
                        :class="row.type === 'video'
                          ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300'
                          : 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300'"
                      >
                        {{ row.type === 'video' ? 'تصویری' : 'صوتی' }}
                      </span>
                    </td>
                    <td class="py-2.5 px-3">
                      <span class="px-2 py-0.5 rounded-md font-semibold" :class="statusBadgeClass(row.status)">
                        {{ statusLabel(row.status) }}
                      </span>
                    </td>
                    <td class="py-2.5 px-3 font-semibold tabular-nums text-gray-800 dark:text-gray-200">
                      {{ row.status === 'ended' ? formatDuration(row.duration_seconds) : '—' }}
                    </td>
                    <td class="py-2.5 px-3 text-gray-500">{{ formatDateTime(row.started_at) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Pagination -->
            <div v-if="callsMeta && callsMeta.last_page > 1" class="flex items-center justify-between pt-2 text-xs text-gray-500">
              <span>صفحه {{ formatNumber(callsMeta.current_page) }} از {{ formatNumber(callsMeta.last_page) }} (مجموع {{ formatNumber(callsMeta.total) }})</span>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  :disabled="callsMeta.current_page <= 1"
                  @click="fetchCalls(callsMeta.current_page - 1)"
                  class="px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 disabled:opacity-40 cursor-pointer"
                >
                  قبلی
                </button>
                <button
                  type="button"
                  :disabled="callsMeta.current_page >= callsMeta.last_page"
                  @click="fetchCalls(callsMeta.current_page + 1)"
                  class="px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 disabled:opacity-40 cursor-pointer"
                >
                  بعدی
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </AdminMasterPage>
</template>

<script>
import AdminMasterPage from '@/views/page/admin/layouts/AdminMasterPage.vue';
import AdminReportStatCard from '@/views/components/admin/report/AdminReportStatCard.vue';
import AdminReportChartCard from '@/views/components/admin/report/AdminReportChartCard.vue';
import ComparisonLineChart from '@/views/components/chart/ComparisonLineChart.vue';
import DoughnutChart from '@/views/components/chart/DoughnutChart.vue';
import AdminBarChart from '@/views/components/chart/AdminBarChart.vue';
import AsyncSearchSelect from '@/views/components/multiselect/AsyncSearchSelect.vue';
import axiosInstance from '@/store/axiosInstance';

function toLocalIso(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const MESSAGE_TYPE_LABELS = {
  text: 'متن',
  photo: 'تصویر',
  video: 'ویدئو',
  voice: 'پیام صوتی',
  audio: 'موسیقی/فایل صوتی',
  file: 'فایل',
  sticker: 'استیکر',
  location: 'موقعیت مکانی',
};

const CALL_STATUS_LABELS = {
  ended: 'برقرار شده',
  missed: 'بی‌پاسخ',
  rejected: 'رد شده',
  cancelled: 'لغو شده',
  failed: 'ناموفق',
  busy: 'اشغال',
  ringing: 'در حال زنگ',
  active: 'در حال مکالمه',
};

export default {
  name: 'AdminMessengerReport',
  components: {
    AdminMasterPage,
    AdminReportStatCard,
    AdminReportChartCard,
    ComparisonLineChart,
    DoughnutChart,
    AdminBarChart,
    AsyncSearchSelect,
  },
  data() {
    const today = new Date();
    const start = new Date();
    start.setDate(today.getDate() - 29);

    return {
      loading: false,
      refreshing: false,
      exporting: false,
      callsLoading: false,
      fetchError: '',
      overview: null,
      calls: [],
      callsMeta: null,
      activePreset: '30d',
      activeTab: 'charts',
      leaderboardTab: 'messages',
      callSearch: '',
      callSearchTimer: null,
      callSort: 'newest',
      selectedUserList: [],
      filters: {
        dateFrom: toLocalIso(start),
        dateTo: toLocalIso(today),
        userId: null,
        callType: 'all',
        callStatus: 'all',
        direction: 'all',
      },
      datePresets: [
        { slug: 'today', title: 'امروز', days: 0 },
        { slug: '7d', title: '۷ روز گذشته', days: 6 },
        { slug: '30d', title: '۳۰ روز گذشته', days: 29 },
        { slug: '90d', title: '۹۰ روز گذشته', days: 89 },
        { slug: 'all', title: 'همه زمان‌ها', days: null },
      ],
      viewTabs: [
        { id: 'charts', label: 'نمودارها و تحلیل‌ها' },
        { id: 'leaderboard', label: 'برترین کاربران مسنجر و تماس‌ها' },
        { id: 'calls', label: 'تاریخچه کامل تماس‌ها' },
      ],
      leaderboardModes: [
        { id: 'messages', label: 'پرمصرف‌ترین کاربران مسنجر (پیام)' },
        { id: 'calls', label: 'بیشترین تماس‌ها (کلی)' },
        { id: 'directions', label: 'بیشترین تماس خروجی و ورودی' },
      ],
    };
  },
  computed: {
    canExport() {
      return typeof this.$can === 'function'
        ? this.$can('messenger.reports.export')
        : true;
    },
    periodBadgeText() {
      const p = this.overview?.period;
      if (!p) return '';
      if (p.all_time) return 'بازه: کل زمان';
      return `${this.formatShortDate(p.date_from)} تا ${this.formatShortDate(p.date_to)}`;
    },
    dailyTrendChart() {
      const rows = this.overview?.daily_series || [];
      return {
        labels: rows.map((r) => this.formatShortDate(r.date)),
        datasets: [
          {
            label: 'پیام‌ها',
            data: rows.map((r) => r.messages),
            lineColor: 'rgba(59, 130, 246, 1)',
            fillColor: 'rgba(59, 130, 246, 0.14)',
          },
          {
            label: 'تماس صوتی',
            data: rows.map((r) => r.audio_calls),
            lineColor: 'rgba(16, 185, 129, 1)',
            fillColor: 'rgba(16, 185, 129, 0.12)',
          },
          {
            label: 'تماس تصویری',
            data: rows.map((r) => r.video_calls),
            lineColor: 'rgba(139, 92, 246, 1)',
            fillColor: 'rgba(139, 92, 246, 0.12)',
          },
        ],
      };
    },
    callStatusMix() {
      const c = this.overview?.calls;
      if (!c) return { labels: [], data: [], colors: [] };
      const items = [
        { label: 'برقرار شده', value: c.ended_calls || 0, color: '#10b981' },
        { label: 'بی‌پاسخ', value: c.missed_calls || 0, color: '#f59e0b' },
        { label: 'رد شده', value: c.rejected_calls || 0, color: '#f43f5e' },
        { label: 'لغو شده', value: c.cancelled_calls || 0, color: '#64748b' },
        { label: 'ناموفق', value: c.failed_calls || 0, color: '#ef4444' },
      ].filter((i) => i.value > 0);
      return {
        labels: items.map((i) => i.label),
        data: items.map((i) => i.value),
        colors: items.map((i) => i.color),
      };
    },
    callTypeMix() {
      const c = this.overview?.calls;
      if (!c) return { labels: [], data: [], colors: [] };
      const items = [
        { label: 'تماس صوتی', value: c.audio_calls || 0, color: '#0ea5e9' },
        { label: 'تماس تصویری', value: c.video_calls || 0, color: '#8b5cf6' },
      ].filter((i) => i.value > 0);
      return {
        labels: items.map((i) => i.label),
        data: items.map((i) => i.value),
        colors: items.map((i) => i.color),
      };
    },
    messageTypesChart() {
      const rows = this.overview?.message_types || [];
      return {
        labels: rows.map((r) => MESSAGE_TYPE_LABELS[r.type] || r.type),
        data: rows.map((r) => r.count),
      };
    },
    topMessageBarData() {
      const rows = (this.overview?.top_message_users || []).slice(0, 10);
      return {
        labels: rows.map((r) => r.user?.name || ('#' + r.user_id)),
        data: rows.map((r) => r.messages_count),
      };
    },
    topCallBarData() {
      const rows = (this.overview?.top_call_users || []).slice(0, 10);
      return {
        labels: rows.map((r) => r.user?.name || ('#' + r.user_id)),
        data: rows.map((r) => r.total_calls),
      };
    },
  },
  mounted() {
    this.refreshAll();
  },
  beforeUnmount() {
    clearTimeout(this.callSearchTimer);
  },
  methods: {
    buildParams() {
      const p = {};
      if (this.filters.dateFrom) p.date_from = this.filters.dateFrom;
      if (this.filters.dateTo) p.date_to = this.filters.dateTo;
      if (this.filters.userId) p.user_id = this.filters.userId;
      if (this.filters.callType !== 'all') p.call_type = this.filters.callType;
      if (this.filters.callStatus !== 'all') p.call_status = this.filters.callStatus;
      if (this.filters.userId && this.filters.direction !== 'all') p.direction = this.filters.direction;
      return p;
    },
    async refreshAll() {
      this.refreshing = true;
      await Promise.all([this.fetchOverview(), this.fetchCalls(1)]);
      this.refreshing = false;
    },
    async fetchOverview() {
      this.loading = true;
      this.fetchError = '';
      try {
        const res = await axiosInstance.get('/admin/messenger/reports/overview', {
          params: this.buildParams(),
        });
        this.overview = res.data?.data || null;
      } catch (e) {
        this.fetchError = e?.response?.data?.message || 'خطا در دریافت آمار پیام‌رسان و تماس‌ها.';
      } finally {
        this.loading = false;
      }
    },
    async fetchCalls(page = 1) {
      this.callsLoading = true;
      try {
        const res = await axiosInstance.get('/admin/messenger/reports/calls', {
          params: {
            ...this.buildParams(),
            q: this.callSearch.trim() || undefined,
            sort: this.callSort,
            per_page: 15,
            page,
          },
        });
        this.calls = res.data?.data || [];
        this.callsMeta = res.data?.meta || null;
      } catch (e) {
        this.calls = [];
      } finally {
        this.callsLoading = false;
      }
    },
    applyPreset(preset) {
      this.activePreset = preset.slug;
      if (preset.days === null) {
        this.filters.dateFrom = '';
        this.filters.dateTo = '';
      } else {
        const today = new Date();
        const from = new Date();
        from.setDate(today.getDate() - preset.days);
        this.filters.dateFrom = toLocalIso(from);
        this.filters.dateTo = toLocalIso(today);
      }
      this.applyFilters();
    },
    onManualDateChange() {
      this.activePreset = '';
      this.applyFilters();
    },
    applyFilters() {
      this.fetchOverview();
      this.fetchCalls(1);
    },
    mapSearchUser(u) {
      const name = u.name || u.username || `#${u.id}`;
      const suffix = u.username ? ` (@${u.username})` : '';
      return { ...u, title: `${name}${suffix}` };
    },
    onUserPicked(list) {
      if (!Array.isArray(list) || !list.length) {
        this.selectedUserList = [];
        this.filters.userId = null;
        this.filters.direction = 'all';
      } else {
        const latest = list[list.length - 1];
        this.selectedUserList = [latest];
        this.filters.userId = latest.id;
      }
      this.applyFilters();
    },
    selectUser(u) {
      if (!u?.id) return;
      const mapped = this.mapSearchUser(u);
      this.selectedUserList = [mapped];
      this.filters.userId = mapped.id;
      this.applyFilters();
    },
    clearSelectedUser() {
      this.selectedUserList = [];
      this.filters.userId = null;
      this.filters.direction = 'all';
      this.applyFilters();
    },
    onCallSearchInput() {
      clearTimeout(this.callSearchTimer);
      this.callSearchTimer = setTimeout(() => {
        this.fetchCalls(1);
      }, 320);
    },
    async exportReport() {
      if (this.exporting) return;
      this.exporting = true;
      try {
        const res = await axiosInstance.get('/admin/messenger/reports/export', {
          params: this.buildParams(),
        });
        const rows = res.data?.data || [];
        const headers = ['Call UUID', 'Caller', 'Callee', 'Type', 'Status', 'Duration (sec)', 'Started At', 'Ended At'];
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [headers.join(',')];
        for (const r of rows) {
          lines.push([
            esc(r.call_uuid),
            esc(r.caller),
            esc(r.callee),
            esc(r.type === 'video' ? 'تصویری' : 'صوتی'),
            esc(this.statusLabel(r.status)),
            esc(r.duration_seconds),
            esc(r.started_at ? this.formatDateTime(r.started_at) : ''),
            esc(r.ended_at ? this.formatDateTime(r.ended_at) : ''),
          ].join(','));
        }
        const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `messenger-report-${toLocalIso(new Date())}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } finally {
        this.exporting = false;
      }
    },
    statusLabel(st) {
      return CALL_STATUS_LABELS[st] || st;
    },
    statusBadgeClass(st) {
      if (st === 'ended') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300';
      if (st === 'missed') return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
      if (st === 'rejected' || st === 'failed') return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300';
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
    },
    userInitials(u) {
      const name = String(u?.name || u?.username || '?').trim();
      return name.slice(0, 1).toUpperCase();
    },
    formatNumber(n) {
      return new Intl.NumberFormat('fa-IR').format(Number(n || 0));
    },
    formatDecimal(n) {
      return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(Number(n || 0));
    },
    formatDuration(sec) {
      const s = Math.max(0, Math.floor(Number(sec || 0)));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const rem = s % 60;
      if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
      return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    },
    formatDurationLong(sec) {
      const s = Math.max(0, Math.floor(Number(sec || 0)));
      if (s < 60) return `${this.formatNumber(s)} ثانیه`;
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      if (h > 0) return `${this.formatNumber(h)} ساعت و ${this.formatNumber(m)} دقیقه`;
      return `${this.formatNumber(m)} دقیقه`;
    },
    formatShortDate(iso) {
      if (!iso) return '—';
      try {
        return new Date(iso).toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' });
      } catch {
        return iso;
      }
    },
    formatDateTime(iso) {
      if (!iso) return '—';
      try {
        return new Date(iso).toLocaleString('fa-IR', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
      } catch {
        return iso;
      }
    },
  },
};
</script>
