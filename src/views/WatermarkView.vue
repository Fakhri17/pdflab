<script setup>
import { onUnmounted } from 'vue'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  RotateCcw,
  ShieldCheck,
  Type,
} from '@lucide/vue'
import UploadZone from '@/components/shared/UploadZone.vue'
import Loader from '@/components/shared/Loader.vue'
import ProgressBar from '@/components/shared/ProgressBar.vue'
import { useWatermarkStore } from '@/stores/useWatermarkStore'

const store = useWatermarkStore()
const previewTiles = Array.from({ length: 12 }, (_, index) => index)
function handlePdf(files) {
  store.addFile(files)
}
function handleImage(event) {
  store.addImage(event.target.files)
  event.target.value = ''
}
function clear() {
  store.reset()
}
onUnmounted(clear)
</script>

<template>
  <main :class="store.hasFile ? 'pb-10' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8'">
    <template v-if="!store.hasFile">
      <section class="mx-auto max-w-3xl text-center">
        <p class="text-sm font-semibold text-indigo-600">Watermark PDF</p>
        <h1 class="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          Tambahkan watermark ke PDF
        </h1>
        <p class="mx-auto mt-3 max-w-xl text-slate-500">
          Lindungi dokumen dengan watermark teks atau gambar langsung dari browser.
        </p>
        <div class="mt-10"><UploadZone :multiple="false" @files="handlePdf" /></div>
        <div
          v-if="store.error"
          class="mt-4 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-left text-sm text-red-700"
          role="alert"
        >
          <AlertCircle :size="19" class="mt-0.5 shrink-0" />
          <p>{{ store.error }}</p>
        </div>
        <div class="mt-6 grid gap-3 text-center text-xs text-slate-500 sm:grid-cols-3">
          <div class="flex items-center justify-center gap-2">
            <ShieldCheck :size="16" class="text-emerald-500" /> 100% client-side
          </div>
          <div class="flex items-center justify-center gap-2">
            <CheckCircle2 :size="16" class="text-emerald-500" /> Teks & gambar
          </div>
          <div class="flex items-center justify-center gap-2">
            <CheckCircle2 :size="16" class="text-emerald-500" /> Live preview
          </div>
        </div>
      </section>
    </template>

    <template v-else>
      <div class="mx-auto max-w-[1600px] px-4 pt-8 sm:px-6 lg:px-8">
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-sm font-semibold text-indigo-600">Watermark PDF</p>
            <h1 class="mt-1 text-2xl font-bold text-slate-950">Atur watermark</h1>
          </div>
          <button
            class="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            @click="clear"
          >
            <RotateCcw :size="16" /> Ganti PDF
          </button>
        </div>
        <div v-if="store.isLoading" class="rounded-2xl border border-slate-200 bg-white p-10">
          <Loader label="Membuat preview halaman pertama..." />
        </div>
        <div v-else class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_480px]">
          <section
            class="flex min-h-[680px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 p-5 shadow-sm lg:p-8"
          >
            <div
              v-if="store.preview"
              class="relative max-h-[900px] max-w-full overflow-hidden bg-white shadow-xl"
            >
              <img
                :src="store.preview || store.basePreview"
                alt="Preview halaman pertama PDF"
                class="block max-h-[900px] max-w-full object-contain"
              />
              <div v-if="false" class="hidden">
                <template v-if="store.options.type === 'text'">
                  <div
                    v-if="store.options.tile"
                    class="absolute inset-0 grid grid-cols-3 grid-rows-4 place-items-center gap-3 overflow-hidden"
                  >
                    <span
                      v-for="tile in previewTiles"
                      :key="tile"
                      class="whitespace-nowrap font-bold"
                      :style="{
                        color: store.options.color,
                        opacity: store.options.opacity / 100,
                        fontFamily: store.options.fontFamily,
                        fontWeight: store.options.fontStyle === 'bold' ? '700' : '400',
                        fontStyle: store.options.fontStyle === 'italic' ? 'italic' : 'normal',
                        transform: `rotate(${store.options.rotation}deg)`,
                      }"
                      >{{ store.options.text || 'WATERMARK' }}</span
                    >
                  </div>
                  <span
                    v-else
                    class="absolute left-0 top-0 max-w-[80%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center"
                    :style="{
                      left: `${store.options.x}%`,
                      top: `${store.options.y}%`,
                      color: store.options.color,
                      opacity: store.options.opacity / 100,
                      fontFamily: store.options.fontFamily,
                      fontWeight: store.options.fontStyle === 'bold' ? '700' : '400',
                      fontStyle: store.options.fontStyle === 'italic' ? 'italic' : 'normal',
                      fontSize: `${Math.max(8, store.options.fontSize * previewScale)}px`,
                      letterSpacing: `${store.options.characterSpacing * previewScale}px`,
                      transform: `rotate(${store.options.rotation}deg)`,
                    }"
                    >{{ store.options.text || 'WATERMARK' }}</span
                  >
                </template>
                <img
                  v-else-if="store.imagePreview"
                  :src="store.imagePreview"
                  alt="Preview gambar watermark"
                  class="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 object-contain"
                  :style="{
                    left: `${store.options.x}%`,
                    top: `${store.options.y}%`,
                    width: `${store.options.imageScale}%`,
                    opacity: store.options.opacity / 100,
                    transform: `rotate(${store.options.imageRotation}deg)`,
                  }"
                />
              </div>
            </div>
            <p v-if="store.previewError" class="mt-3 max-w-lg text-center text-xs text-amber-700">
              Preview watermark gagal diperbarui: {{ store.previewError }}
            </p>
          </section>

          <section
            class="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div class="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                class="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold"
                :class="
                  store.options.type === 'text'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-500'
                "
                @click="store.options.type = 'text'"
              >
                <Type :size="17" /> Text
              </button>
              <button
                class="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold"
                :class="
                  store.options.type === 'image'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-500'
                "
                @click="store.options.type = 'image'"
              >
                <ImageIcon :size="17" /> Image
              </button>
            </div>

            <div v-if="store.options.type === 'text'" class="space-y-4">
              <label class="block text-sm font-semibold text-slate-700"
                >Teks watermark<input
                  v-model="store.options.text"
                  type="text"
                  placeholder="CONFIDENTIAL"
                  class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              /></label>
              <div class="grid grid-cols-[1fr_90px] gap-3">
                <label class="text-sm font-semibold text-slate-700"
                  >Ukuran font<input
                    v-model.number="store.options.fontSize"
                    type="range"
                    min="8"
                    max="160"
                    class="mt-3 w-full accent-indigo-600" /></label
                ><input
                  v-model.number="store.options.fontSize"
                  type="number"
                  min="8"
                  max="160"
                  class="mt-6 h-10 rounded-lg border border-slate-200 px-2 text-sm"
                />
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-sm font-semibold text-slate-700"
                  >Font<select
                    v-model="store.options.fontFamily"
                    class="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Helvetica">Helvetica</option>
                    <option value="Times Roman">Times Roman</option>
                    <option value="Courier">Courier</option>
                  </select></label
                ><label class="block text-sm font-semibold text-slate-700"
                  >Gaya<select
                    v-model="store.options.fontStyle"
                    class="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="normal">Normal</option>
                    <option value="bold">Bold</option>
                    <option value="italic">Italic</option>
                  </select></label
                >
              </div>
              <label class="block text-sm font-semibold text-slate-700"
                >Jarak antar huruf
                <span class="font-normal text-slate-400"
                  >{{ store.options.characterSpacing }} pt</span
                ><input
                  v-model.number="store.options.characterSpacing"
                  type="range"
                  min="0"
                  max="12"
                  step="0.5"
                  class="mt-2 w-full accent-indigo-600"
              /></label>
              <div class="grid grid-cols-[1fr_auto] items-center gap-3">
                <label class="text-sm font-semibold text-slate-700"
                  >Warna teks<span class="mt-1 block text-xs font-normal text-slate-400">{{
                    store.options.color
                  }}</span></label
                ><input
                  v-model="store.options.color"
                  type="color"
                  class="size-10 cursor-pointer rounded border-0 p-0"
                />
              </div>
              <label class="block text-sm font-semibold text-slate-700"
                >Rotasi <span class="font-normal text-slate-400">{{ store.options.rotation }}°</span
                ><input
                  v-model.number="store.options.rotation"
                  type="range"
                  min="-180"
                  max="180"
                  class="mt-2 w-full accent-indigo-600"
              /></label>
              <label class="flex items-center gap-3 text-sm font-semibold text-slate-700"
                ><input
                  v-model="store.options.tile"
                  type="checkbox"
                  class="size-4 accent-indigo-600"
                />
                Tile / ulangi watermark</label
              >
              <label v-if="store.options.tile" class="block text-sm font-semibold text-slate-700"
                >Jarak tile (pt)<input
                  v-model.number="store.options.tileSpacing"
                  type="number"
                  min="0"
                  max="500"
                  class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              /></label>
            </div>

            <div v-else class="space-y-4">
              <label class="block text-sm font-semibold text-slate-700"
                >Gambar watermark<input
                  type="file"
                  accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                  class="mt-1.5 block w-full rounded-lg border border-slate-200 p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:font-semibold file:text-indigo-700"
                  @change="handleImage"
              /></label>
              <p v-if="store.imageFile" class="text-xs text-slate-500">
                {{ store.imageFile.name }}
              </p>
              <label class="block text-sm font-semibold text-slate-700"
                >Skala gambar
                <span class="font-normal text-slate-400">{{ store.options.imageScale }}%</span
                ><input
                  v-model.number="store.options.imageScale"
                  type="range"
                  min="5"
                  max="100"
                  class="mt-2 w-full accent-indigo-600"
              /></label>
              <label class="block text-sm font-semibold text-slate-700"
                >Rotasi gambar
                <span class="font-normal text-slate-400">{{ store.options.imageRotation }}°</span
                ><input
                  v-model.number="store.options.imageRotation"
                  type="range"
                  min="-180"
                  max="180"
                  class="mt-2 w-full accent-indigo-600"
              /></label>
            </div>

            <label class="block text-sm font-semibold text-slate-700"
              >Opacity <span class="font-normal text-slate-400">{{ store.options.opacity }}%</span
              ><input
                v-model.number="store.options.opacity"
                type="range"
                min="0"
                max="100"
                class="mt-2 w-full accent-indigo-600"
            /></label>
            <label class="block text-sm font-semibold text-slate-700"
              >Posisi<select
                v-model="store.options.position"
                class="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
              >
                <option value="top-left">Kiri atas</option>
                <option value="top-center">Tengah atas</option>
                <option value="top-right">Kanan atas</option>
                <option value="middle-left">Kiri tengah</option>
                <option value="center">Tengah</option>
                <option value="middle-right">Kanan tengah</option>
                <option value="bottom-left">Kiri bawah</option>
                <option value="bottom-center">Tengah bawah</option>
                <option value="bottom-right">Kanan bawah</option>
              </select></label
            >
            <label class="block text-sm font-semibold text-slate-700"
              >Halaman <span class="font-normal text-slate-400">(kosong = semua)</span
              ><input
                v-model="store.options.pages"
                type="text"
                placeholder="Contoh: 1-3, 5"
                class="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
            /></label>
            <div
              v-if="store.warning"
              class="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700"
            >
              {{ store.warning }}
            </div>
            <div
              v-if="store.error"
              class="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              role="alert"
            >
              <AlertCircle :size="17" class="mt-0.5 shrink-0" />{{ store.error }}
            </div>
            <div v-if="store.isProcessing" class="space-y-3">
              <ProgressBar :value="store.progress" label="Menerapkan watermark..." />
            </div>
            <button
              :disabled="!store.canProcess"
              class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              @click="store.process"
            >
              <Download :size="18" />
              {{ store.isProcessing ? 'Memproses...' : 'Terapkan & download PDF' }}
            </button>
          </section>
        </div>
      </div>
    </template>
  </main>
</template>
