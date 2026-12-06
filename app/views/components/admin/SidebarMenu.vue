<template>
    <div>
        <div class="py-1 lg:py-3 lg:bg-gray-50/90 lg:dark:bg-gray-900/60 lg:border lg:border-gray-200/80 lg:dark:border-gray-800 lg:rounded-2xl max-w-none lg:max-w-[15.25rem] mx-auto space-y-1 lg:space-y-1.5 lg:px-2.5 text-[11.5px] lg:text-[13px] font-medium lg:shadow-sm">
            <div v-for="menuItem in menuItemsWithBadges" :key="menuItem.key">
                <!-- Group with submenu -->
                <Disclosure
                    v-if="menuItem.submenu && menuItem.submenu.length > 0"
                    :default-open="isGroupActive(menuItem)"
                    v-slot="{ open }"
                >
                    <DisclosureButton
                        class="group/menu flex items-center justify-between w-full px-2 py-1.5 lg:px-2.5 lg:py-2 rounded-xl transition-all duration-200 cursor-pointer"
                        :class="isGroupActive(menuItem)
                            ? 'bg-white dark:bg-gray-800/90 text-gray-950 dark:text-white shadow-sm ring-1 ring-gray-200/70 dark:ring-gray-700/70'
                            : 'text-gray-700 dark:text-gray-200 hover:bg-white/80 dark:hover:bg-gray-800/60 hover:text-gray-950 dark:hover:text-white'"
                    >
                        <div class="flex items-center gap-2 lg:gap-2.5 min-w-0">
                            <span
                                class="w-6 h-6 lg:w-8 lg:h-8 rounded-lg lg:rounded-xl p-1 lg:p-1.5 shrink-0 flex items-center justify-center transition-all duration-200 group-hover/menu:scale-105"
                                :class="isGroupActive(menuItem)
                                    ? 'bg-amber-400 text-gray-950 shadow-sm'
                                    : 'bg-gray-200/70 dark:bg-gray-800 text-gray-600 dark:text-gray-300 group-hover/menu:bg-amber-400/20 group-hover/menu:text-amber-600 dark:group-hover/menu:text-amber-400'"
                                v-html="getMenuIcon(menuItem)"
                            ></span>
                            <span class="truncate" :class="isGroupActive(menuItem) ? 'font-bold' : 'font-semibold'">
                                {{ menuItem.title }}
                            </span>
                        </div>
                        <svg
                            class="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0 transition-colors duration-200"
                            :class="open ? 'text-amber-500' : 'text-gray-400 group-hover/menu:text-gray-600 dark:group-hover/menu:text-gray-300'"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                        >
                            <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14" />
                            <path v-if="!open" stroke-linecap="round" stroke-linejoin="round" d="M12 5v14" />
                        </svg>
                    </DisclosureButton>

                    <transition
                        enter-active-class="transition duration-200 ease-out"
                        enter-from-class="opacity-0 -translate-y-1"
                        enter-to-class="opacity-100 translate-y-0"
                        leave-active-class="transition duration-150 ease-in"
                        leave-from-class="opacity-100 translate-y-0"
                        leave-to-class="opacity-0 -translate-y-1"
                    >
                        <DisclosurePanel class="relative mt-1 lg:mt-1.5 mb-1.5 lg:mb-2 space-y-0.5 lg:space-y-1 ms-[1.25rem] lg:ms-[1.625rem] ps-3 lg:ps-4 border-s-2 border-gray-200 dark:border-gray-700/80 text-[11px] lg:text-[12.5px]">
                            <router-link
                                v-for="sub in menuItem.submenu"
                                :key="sub.key"
                                :to="sub.link ? { name: sub.link } : '#'"
                                class="group/sub relative flex items-center justify-between px-2 py-1 lg:px-2.5 lg:py-1.5 rounded-lg transition-all duration-150"
                                :class="$route.name == sub.link
                                    ? 'bg-amber-400/15 text-gray-950 dark:text-amber-300 font-bold'
                                    : 'text-gray-600 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-gray-800/50 hover:text-gray-950 dark:hover:text-amber-300 hover:-translate-x-0.5'"
                                :data-active="$route.name == sub.link"
                                :data-route-name="sub.link"
                            >
                                <!-- Dot centered directly on the vertical guide line -->
                                <span
                                    class="absolute -start-[1rem] lg:-start-[1.3125rem] top-1/2 -translate-y-1/2 w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full ring-2 ring-gray-50 dark:ring-gray-900 transition-all duration-200"
                                    :class="$route.name == sub.link
                                        ? 'bg-amber-400 ring-amber-400/30 scale-125'
                                        : 'bg-gray-300 dark:bg-gray-600 group-hover/sub:bg-amber-400 group-hover/sub:scale-110'"
                                ></span>
                                <span class="truncate">{{ sub.title }}</span>
                                <span
                                    v-if="sub.badge && sub.badge > 0"
                                    class="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-800 dark:text-amber-300 border border-amber-300/60 dark:border-amber-600/40 text-[10px] font-bold min-w-[1.25rem] text-center"
                                >
                                    {{ sub.badge > 99 ? '۹۹+' : Number(sub.badge).toLocaleString('fa-IR') }}
                                </span>
                            </router-link>
                        </DisclosurePanel>
                    </transition>
                </Disclosure>

                <!-- Single link item -->
                <router-link
                    v-else
                    :to="menuItem.link ? { name: menuItem.link } : '#'"
                    class="group/menu flex items-center gap-2 lg:gap-2.5 w-full px-2 py-1.5 lg:px-2.5 lg:py-2 rounded-xl transition-all duration-200"
                    :class="$route.name == menuItem.link
                        ? 'bg-white dark:bg-gray-800/90 text-gray-950 dark:text-white font-bold shadow-sm ring-1 ring-gray-200/70 dark:ring-gray-700/70'
                        : 'text-gray-700 dark:text-gray-200 font-semibold hover:bg-white/80 dark:hover:bg-gray-800/60 hover:text-gray-950 dark:hover:text-white'"
                    :data-active="$route.name == menuItem.link"
                    :data-route-name="menuItem.link"
                >
                    <span
                        class="w-6 h-6 lg:w-8 lg:h-8 rounded-lg lg:rounded-xl p-1 lg:p-1.5 shrink-0 flex items-center justify-center transition-all duration-200 group-hover/menu:scale-105"
                        :class="$route.name == menuItem.link
                            ? 'bg-amber-400 text-gray-950 shadow-sm'
                            : 'bg-gray-200/70 dark:bg-gray-800 text-gray-600 dark:text-gray-300 group-hover/menu:bg-amber-400/20 group-hover/menu:text-amber-600 dark:group-hover/menu:text-amber-400'"
                        v-html="getMenuIcon(menuItem)"
                    ></span>
                    <span class="truncate">{{ menuItem.title }}</span>
                </router-link>
            </div>
        </div>
    </div>
</template>

<script>
import { useAuthStore } from "@/stores/auth";
import { useAdminCommentsStore } from "@/stores/adminComments";
import { useAdminCoursePublishStore } from "@/stores/adminCoursePublish";
import { Disclosure, DisclosureButton, DisclosurePanel } from "@headlessui/vue";
import { ADMIN_MENU_ITEMS } from "@/config/adminMenuItems";
import { ADMIN_SOLAR_ICONS } from "@/config/adminSolarIcons";
import { filterAdminMenuByPermission } from "@/utils/adminMenu";
import { COURSE_PUBLISH_QUEUE_PERMS } from "@/utils/coursePublish";

export default {
    setup() {
        return {
            authStore: useAuthStore(),
            adminCommentsStore: useAdminCommentsStore(),
            coursePublishStore: useAdminCoursePublishStore(),
        };
    },
    components: {
        Disclosure,
        DisclosureButton,
        DisclosurePanel,
    },
    computed: {
        unapprovedCommentsCount() {
            return this.adminCommentsStore.unapprovedCommentsCount;
        },
        pendingPublishCount() {
            return this.coursePublishStore.pendingCount;
        },
        user() {
            return this.authStore.status.userInfo;
        },
        visibleMenuItems() {
            return filterAdminMenuByPermission(this.user, this.menuItems);
        },
        menuItemsWithBadges() {
            return this.visibleMenuItems.map((item) => {
                if (item.submenu) {
                    return {
                        ...item,
                        submenu: item.submenu.map((sub) => {
                            if (sub.key === "comments") {
                                return {
                                    ...sub,
                                    badge: this.unapprovedCommentsCount > 0 ? this.unapprovedCommentsCount : null,
                                };
                            }
                            if (sub.key === "course-requests") {
                                return {
                                    ...sub,
                                    badge: this.pendingPublishCount > 0 ? this.pendingPublishCount : null,
                                };
                            }
                            return sub;
                        }),
                    };
                }
                return item;
            });
        },
    },
    data() {
        return {
            menuItems: ADMIN_MENU_ITEMS,
        };
    },
    methods: {
        getMenuIcon(menuItem) {
            return ADMIN_SOLAR_ICONS[menuItem.key] || menuItem.icon || "";
        },
        isGroupActive(menuItem) {
            return Boolean(menuItem.submenu?.some((sub) => this.$route.name === sub.link));
        },
        logout() {
            this.authStore.logout();
            this.$router.push("/");
        },
        scrollToActiveItem() {
            this.$nextTick(() => {
                const activeElement = this.$el.querySelector('[data-active="true"]');
                if (activeElement) {
                    let scrollableContainer = activeElement.parentElement;
                    while (scrollableContainer && scrollableContainer !== document.body) {
                        const style = window.getComputedStyle(scrollableContainer);
                        if (style.overflow === "auto" || style.overflowY === "auto" || style.overflow === "scroll" || style.overflowY === "scroll") {
                            break;
                        }
                        scrollableContainer = scrollableContainer.parentElement;
                    }

                    if (scrollableContainer && scrollableContainer !== document.body) {
                        const containerRect = scrollableContainer.getBoundingClientRect();
                        const elementRect = activeElement.getBoundingClientRect();
                        const scrollTop = scrollableContainer.scrollTop;
                        const elementTop = elementRect.top - containerRect.top + scrollTop;
                        const scrollPosition = elementTop - containerRect.height / 2 + elementRect.height / 2;

                        scrollableContainer.scrollTo({
                            top: Math.max(0, scrollPosition),
                            behavior: "smooth",
                        });
                    } else {
                        activeElement.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                            inline: "nearest",
                        });
                    }
                }
            });
        },
    },
    watch: {
        $route() {
            this.scrollToActiveItem();
        },
    },
    mounted() {
        this.scrollToActiveItem();
        this.adminCommentsStore.fetchUnapprovedCommentsCount();
        if (this.$can(COURSE_PUBLISH_QUEUE_PERMS)) {
            this.coursePublishStore.fetchPendingCount();
        }
    },
};
</script>
