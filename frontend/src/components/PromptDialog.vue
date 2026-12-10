<template>
    <div>
        <div v-if="visible" class="overlay" @click.self="close">
            <div class="card">
                <div class="header">
                    <h3>生成你的键盘使用报告</h3>
                    <span class="close" @click="close">×</span>
                </div>
                <p class="desc">
                    我们已经帮你生成了一段分析提示词<br />
                    复制后粘贴到 ChatGPT / DeepSeek 即可生成报告
                </p>
                <div class="prompt-box">
                    <pre v-if="expanded">{{ prompt }}</pre>
                    <pre v-else>{{ shortPrompt }}</pre>
                </div>
                <div class="toggle" @click="expanded = !expanded">
                    {{ expanded ? "收起" : "展开完整提示词" }}
                </div>
                <div class="actions">
                    <button class="primary" @click="copyPrompt">
                        复制提示词
                    </button>
                </div>
                <div class="hint">
                    支持 ChatGPT / DeepSeek / Gemini 等 AI 工具
                </div>
            </div>
        </div>
    </div>
    <div v-if="toast.show" class="toast">
        {{ toast.text }}
    </div>
</template>

<script setup>
import { ref, computed } from "vue"

const props = defineProps({
    modelValue: Boolean,
    prompt: String
})

const emit = defineEmits(["update:modelValue"])

const visible = computed({
    get: () => props.modelValue,
    set: (val) => emit("update:modelValue", val)
})

const expanded = ref(false)

// 截断版本（前500字符）
const shortPrompt = computed(() => {
    if (!props.prompt) return ""
    return props.prompt.slice(0, 500) + "\n...\n（点击展开查看完整内容）"
})

// 关闭
const close = () => {
    visible.value = false
}

// 复制
const copyPrompt = async () => {
    try {
        await navigator.clipboard.writeText(props.prompt)
        showToast("已复制，快去生成你的报告吧")
    } catch (err) {
        // fallback
        const textarea = document.createElement("textarea")
        textarea.value = props.prompt
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand("copy")
        document.body.removeChild(textarea)
        showToast("已复制，快去生成你的报告吧")
    }
}

const toast = ref({
    show: false,
    text: ""
})

const showToast = (text) => {
    toast.value.text = text
    toast.value.show = true
    setTimeout(() => {
        toast.value.show = false
    }, 2000)
}
</script>

<style scoped>
.overlay {
    position: fixed;
    inset: 0;
    background: rgba(20, 24, 31, 0.32);
    display: flex;
    align-items: center;
    justify-content: center;
    backdrop-filter: blur(8px);
}

.card {
    width: min(600px, 90vw);
    max-height: 80vh;
    background: var(--surface-solid);
    border: 1px solid var(--border-hairline);
    border-radius: var(--radius-card);
    padding: 22px;
    box-shadow: var(--shadow-card);
    display: flex;
    flex-direction: column;
}

.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.header h3 {
    margin: 0;
    color: var(--text-1);
    font-size: var(--fs-lg);
    font-weight: 600;
}

.close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    color: var(--text-3);
    cursor: pointer;
    font-size: 18px;
    line-height: 1;
    transition: background var(--dur-fast) ease, color var(--dur-fast) ease;
}

.close:hover {
    background: var(--surface-muted);
    color: var(--text-1);
}

.desc {
    margin: 12px 0;
    color: var(--text-2);
    font-size: var(--fs-md);
    line-height: 1.7;
}

.prompt-box {
    background: var(--surface-muted);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
    padding: 12px;
    overflow: auto;
    max-height: 300px;
    font-family: var(--font-mono);
    font-size: var(--fs-sm);
    color: var(--text-2);
    white-space: pre-wrap;
    word-break: break-word;
    user-select: text;
    -webkit-user-select: text;
}

.prompt-box pre {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
}

.toggle {
    margin-top: 8px;
    color: var(--accent-strong);
    cursor: pointer;
    font-size: var(--fs-sm);
    transition: color var(--dur-fast) ease;
}

.toggle:hover {
    color: var(--accent);
}

.actions {
    display: flex;
    gap: 10px;
    margin-top: 16px;
}

button {
    flex: 1;
    padding: 10px;
    border-radius: 10px;
    cursor: pointer;
    border: none;
    font-family: var(--font-sans);
    font-size: var(--fs-md);
    transition: background var(--dur-fast) ease, transform var(--dur-fast) ease;
}

button:active {
    transform: scale(0.98);
}

.primary {
    background: var(--accent);
    color: #fff;
}

.primary:hover {
    background: var(--accent-strong);
}

.secondary {
    background: var(--surface-muted);
    color: var(--text-2);
}

.hint {
    margin-top: 12px;
    font-size: var(--fs-sm);
    color: var(--text-3);
    text-align: center;
}

.toast {
    position: fixed;
    bottom: 40px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(24, 28, 36, 0.88);
    color: #fff;
    padding: 10px 16px;
    border-radius: var(--radius-pill);
    font-size: var(--fs-sm);
    backdrop-filter: blur(12px);
    z-index: 9999;
    animation: fadeInOut 2s ease;
}

@keyframes fadeInOut {
    0% {
        opacity: 0;
        transform: translate(-50%, 10px);
    }

    10% {
        opacity: 1;
        transform: translate(-50%, 0);
    }

    90% {
        opacity: 1;
    }

    100% {
        opacity: 0;
        transform: translate(-50%, 10px);
    }
}
</style>