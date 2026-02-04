module.exports = {
  devServer: {
    proxy: {
      "^/api": {
        target: "http://localhost:8000", // Laravel URL
        changeOrigin: true,
      },
    },
  },
};
