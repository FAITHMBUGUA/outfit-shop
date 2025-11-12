import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import pkg from "pg";
import bcrypt from "bcryptjs";

const { Pool } = pkg;
const app = express();
const PORT = 5000;

app.use(cors());
app.use(bodyParser.json());


const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "best_outfit_shop",
  password: "your_password_here", 
});


app.post("/register", async (req, res) => {
  const {
    firstName,
    secondName,
    gender,
    role,
    age,
    phone,
    email,
    password,
  } = req.body;

  try {
    
    const existingUser = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: "Email already registered" });
    }

    
    const hashedPassword = await bcrypt.hash(password, 10);

    
    const result = await pool.query(
      `INSERT INTO users 
      (first_name, second_name, gender, role, age, phone_number, email, password)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      RETURNING id, first_name, second_name, email, role`,
      [firstName, secondName, gender, role, age, phone, email, hashedPassword]
    );

    res.status(201).json({
      message: "User registered successfully",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ message: "Error registering user", error: error.message });
  }
});


app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const userResult = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ message: "User not found" });
    }

    const user = userResult.rows[0];
    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    res.json({
      message: "Login successful",
      user: {
        id: user.id,
        name: `${user.first_name} ${user.second_name}`,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Error logging in", error: error.message });
  }
});


app.listen(PORT, () => console.log(`🚀 Backend running on http://localhost:${PORT}`));
