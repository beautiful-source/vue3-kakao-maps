import vue from '@vitejs/plugin-vue';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import VueDevTools from 'vite-plugin-vue-devtools';

export default defineConfig({
  build: {
    lib: {
      entry: {
        index: path.resolve(__dirname, 'src/index.ts'),
        // `vue3-kakao-maps/@utils`가 실제로 가리킬 별도 엔트리포인트.
        // 키를 'utils/index'로 두면 안 된다 — vite-plugin-dts의 롤업이
        // basename(=index)으로 출력 경로를 잡아 index.d.ts끼리 서로 덮어쓴다.
        utils: path.resolve(__dirname, 'src/utils/index.ts')
      },
      // 명시하지 않으면 vite 기본값이 ['es', 'umd']다.
      // 그 경우 fileName이 .cjs로 바꿔줘도 내용물은 AMD/전역 브랜치를 가진 UMD가 나온다.
      formats: ['es', 'cjs'],
      fileName: (format, entryName) => (format === 'es' ? `${entryName}.js` : `${entryName}.cjs`)
    },
    rollupOptions: {
      // 최종 빌드에서 제외할 외부 라이브러리
      // vue를 번들에 넣으면 소비자 앱에 Vue 인스턴스가 둘 생겨 provide/inject가 끊긴다
      external: ['vue']
    }
  },
  plugins: [
    vue(),
    VueDevTools(),
    dts({
      tsconfigPath: './tsconfig.app.json',
      // tsconfig의 include에 루트 파일(env.d.ts, .eslintrc.cjs)이 섞여 있으면
      // 공통 루트가 프로젝트 루트로 잡혀 산출물이 dist/src/로 나간다. 명시적으로 고정한다.
      entryRoot: 'src',
      // 상대경로 import를 전부 인라인해 엔트리당 단일 d.ts로 만든다.
      // 확장자 없는 상대경로('./components')와 './*.vue' 경로는
      // moduleResolution: node16/nodenext에서 해석에 실패하므로 아예 남기지 않는다.
      rollupTypes: true,
      afterBuild: () => {
        // CJS 소비자용 타입. "type": "module" 패키지에서 .d.ts는 무조건 ESM 선언으로
        // 해석되므로, require 조건에는 .d.cts를 따로 줘야 한다 (attw FalseESM 방지).
        // rollupTypes로 상대경로가 사라진 뒤라 단순 복사로 안전하다.
        for (const file of ['index', 'utils']) {
          const from = path.resolve(__dirname, `dist/${file}.d.ts`);
          fs.copyFileSync(from, path.resolve(__dirname, `dist/${file}.d.cts`));
        }
      }
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    host: '0.0.0.0'
  }
});
