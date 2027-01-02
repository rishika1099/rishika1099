# all-MiniLM-L6-v2, 8-bit

The embedding model search falls back on when Gemini and OpenAI can't be reached (see `src/lib/minilm.ts`).

- Source: [sentence-transformers/all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), Apache License 2.0.
- Changed here: the weights were compressed to 8-bit whole numbers with ONNX Runtime's `quantize_dynamic`, from 90 MB to 23 MB.
