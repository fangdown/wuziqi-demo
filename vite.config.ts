import { defineConfig } from "vite";

/** GitHub Pages 项目页为 /<仓库名>/；本地与 CI 外构建用根路径 */
const repo = process.env.GITHUB_REPOSITORY?.split("/")[1];

export default defineConfig({
  base: repo ? `/${repo}/` : "/",
});
