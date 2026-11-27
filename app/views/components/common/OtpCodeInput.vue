<template>
	<form
		autocomplete="on"
		dir="ltr"
		class="relative inline-block select-none m-0 p-0"
		:style="{ width: totalWidth + 'px', height: boxHeight + 'px' }"
		@submit.prevent
	>
		<!-- 6 visual digit box frames (no text here — the real input below renders the actual visible digits) -->
		<div
			aria-hidden="true"
			class="pointer-events-none absolute inset-0 flex items-center"
			:style="{ gap: boxGap + 'px' }"
		>
			<div
				v-for="idx in length"
				:key="idx"
				:style="{ width: boxWidth + 'px', height: boxHeight + 'px' }"
				:class="boxClasses(idx - 1)"
			/>
		</div>

		<!-- Single real, 100% visible, non-transparent input so Android Autofill / iOS QuickType / WebOTP always populates it -->
		<input
			ref="input"
			:id="inputId"
			type="text"
			inputmode="numeric"
			name="one-time-code"
			autocomplete="one-time-code"
			autocapitalize="off"
			autocorrect="off"
			spellcheck="false"
			enterkeyhint="done"
			maxlength="12"
			:disabled="disabled"
			:value="codeString"
			aria-label="کد تایید ۶ رقمی"
			class="otp-real-input relative z-10 block h-full w-full bg-transparent border-0 outline-none focus:outline-none focus:ring-0 font-mono font-bold"
			:class="hasError
				? 'text-rose-600 dark:text-rose-400'
				: 'text-gray-800 dark:text-white'"
			:style="inputStyle"
			@beforeinput="onBeforeInput"
			@input="onInput"
			@change="onInput"
			@compositionend="onInput"
			@paste="onPaste"
			@keyup="onKeyUp"
			@focus="onFocus"
			@blur="onBlur"
		/>
	</form>
</template>

<script>
import { OTP_LENGTH, normalizeOtpCode, splitOtpDigits } from "@/utils/otpInput";

export default {
	name: "OtpCodeInput",
	props: {
		modelValue: {
			type: Array,
			default: () => Array(OTP_LENGTH).fill(""),
		},
		length: {
			type: Number,
			default: OTP_LENGTH,
		},
		hasError: {
			type: Boolean,
			default: false,
		},
		inputId: {
			type: String,
			default: "otp-part-0",
		},
		variant: {
			type: String,
			default: "auth", // 'auth' | 'panel'
		},
		disabled: {
			type: Boolean,
			default: false,
		},
	},
	emits: ["update:modelValue", "complete"],
	data() {
		return {
			isFocused: false,
			lastCompletedCode: "",
			_pollTimer: null,
			_onTextInput: null,
		};
	},
	computed: {
		boxWidth() {
			return this.variant === "panel" ? 40 : 36;
		},
		boxHeight() {
			return this.variant === "panel" ? 48 : 36;
		},
		boxGap() {
			return 8;
		},
		totalWidth() {
			return this.length * this.boxWidth + (this.length - 1) * this.boxGap;
		},
		inputStyle() {
			const step = this.boxWidth + this.boxGap;
			const halfBox = this.boxWidth / 2;
			return {
				fontSize: this.variant === "panel" ? "18px" : "16px",
				paddingLeft: `calc(${halfBox}px - 0.5ch)`,
				paddingRight: "0px",
				letterSpacing: `calc(${step}px - 1ch)`,
			};
		},
		codeString() {
			const raw = Array.isArray(this.modelValue) ? this.modelValue.join("") : "";
			return normalizeOtpCode(raw, this.length);
		},
		digits() {
			return splitOtpDigits(this.codeString, this.length);
		},
		activeIndex() {
			return Math.min(this.codeString.length, this.length - 1);
		},
	},
	watch: {
		codeString(nextVal) {
			if (nextVal.length < this.length) {
				this.lastCompletedCode = "";
			}
			const el = this.$refs.input;
			if (el && el.value !== nextVal) {
				el.value = nextVal;
			}
		},
	},
	mounted() {
		const el = this.$refs.input;
		if (el) {
			this._onTextInput = (e) => {
				const raw = e?.data || el.value || "";
				if (raw) {
					this.applyRawValue(el.value || raw);
				}
			};
			el.addEventListener("textInput", this._onTextInput);
		}

		// Fallback for Android Autofill / WebViews that mutate input.value silently without firing input/change
		this._pollTimer = setInterval(() => {
			const inputEl = this.$refs.input;
			if (!inputEl) return;
			const domVal = inputEl.value || "";
			if (domVal && domVal !== this.codeString) {
				this.applyRawValue(domVal);
			}
		}, 200);
	},
	beforeUnmount() {
		if (this._pollTimer) {
			clearInterval(this._pollTimer);
			this._pollTimer = null;
		}
		const el = this.$refs.input;
		if (el && this._onTextInput) {
			el.removeEventListener("textInput", this._onTextInput);
		}
	},
	methods: {
		focus() {
			const el = this.$refs.input;
			if (!el) return;
			el.focus();
			try {
				const len = el.value?.length || 0;
				el.setSelectionRange(len, len);
			} catch {
				/* ignore */
			}
		},
		onFocus() {
			this.isFocused = true;
			const el = this.$refs.input;
			if (el && el.value && el.value !== this.codeString) {
				this.applyRawValue(el.value);
			}
		},
		onBlur() {
			this.isFocused = false;
			const el = this.$refs.input;
			if (el && el.value && el.value !== this.codeString) {
				this.applyRawValue(el.value);
			}
		},
		onBeforeInput(event) {
			if (!event?.data) return;
			const normalized = normalizeOtpCode(event.data, this.length);
			if (normalized.length === this.length) {
				event.preventDefault();
				this.applyRawValue(normalized);
			}
		},
		onInput(event) {
			const raw = event?.target?.value ?? this.$refs.input?.value ?? "";
			this.applyRawValue(raw);
		},
		onKeyUp() {
			const el = this.$refs.input;
			if (el && el.value !== this.codeString) {
				this.applyRawValue(el.value);
			}
		},
		onPaste(event) {
			const pasted = (event.clipboardData || window.clipboardData)?.getData("text") || "";
			const normalized = normalizeOtpCode(pasted, this.length);
			if (normalized.length > 0) {
				event.preventDefault();
				this.applyRawValue(normalized);
			}
		},
		applyRawValue(raw) {
			const normalized = normalizeOtpCode(raw, this.length);
			const el = this.$refs.input;
			if (el && el.value !== normalized) {
				el.value = normalized;
			}
			const nextArray = splitOtpDigits(normalized, this.length);
			this.$emit("update:modelValue", nextArray);

			if (normalized.length === this.length && normalized !== this.lastCompletedCode) {
				this.lastCompletedCode = normalized;
				this.$nextTick(() => {
					this.$emit("complete", normalized);
				});
			}
		},
		boxClasses(index) {
			const isActive = this.isFocused && this.activeIndex === index;
			const isFilled = Boolean(this.digits[index]);

			if (this.variant === "panel") {
				const base = "rounded-xl border transition-all duration-200";
				if (this.hasError) {
					return `${base} border-rose-400 bg-rose-50 dark:bg-rose-900/20 ${isActive ? "ring-2 ring-rose-400/30" : ""}`;
				}
				return `${base} ${isActive ? "border-amber-400 ring-2 ring-amber-400/30" : isFilled ? "border-amber-400/70 dark:border-amber-500/60" : "border-gray-200 dark:border-gray-700"} bg-gray-50 dark:bg-gray-800/60`;
			}

			const base = "rounded-xl border transition duration-200 bg-slate-400 dark:bg-slate-800 bg-opacity-10";
			if (this.hasError) {
				return `${base} border-rose-500 border-opacity-100`;
			}
			return `${base} ${isActive ? "border-amber-400 border-opacity-100 ring-2 ring-amber-400/25" : isFilled ? "border-amber-400 border-opacity-60" : "border-amber-400 border-opacity-0"}`;
		},
	},
};
</script>

<style scoped>
.otp-real-input {
	box-sizing: border-box;
	overflow: hidden;
	white-space: nowrap;
	text-align: left;
	direction: ltr;
}
</style>
