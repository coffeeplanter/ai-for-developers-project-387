import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
  input: "spec/tsp-output/@typespec/openapi3/openapi.yaml",
  output: "client/src/api",
});
