const bcrypt = require("bcrypt");

const password = "admin123"; // password yang MAU kamu pakai
bcrypt.hash(password, 10, (err, hash) => {
  console.log(hash);
})