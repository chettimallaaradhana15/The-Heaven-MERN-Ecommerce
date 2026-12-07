import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [message, setMessage] = useState("Loading products...");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function loadProducts() {
    try {
      const r = await fetch(`${API}/api/products`);
      if (!r.ok) throw new Error();
      setProducts(await r.json()); setMessage("");
    } catch { setMessage("Could not reach the API. Start the server and MongoDB."); }
  }
  useEffect(() => { loadProducts(); }, []);
  function add(product) {
    setCart(old => {
      const found = old.find(x => x._id === product._id);
      return found ? old.map(x => x._id === product._id ? {...x, quantity:x.quantity+1} : x)
        : [...old, {...product, quantity:1}];
    });
  }
  async function login(e) {
    e.preventDefault();
    const r = await fetch(`${API}/api/auth/login`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({email,password}) });
    const data = await r.json();
    if (!r.ok) return setMessage(data.message || "Login failed");
    setToken(data.token); localStorage.setItem("token", data.token); setMessage(`Welcome, ${data.user.name}`);
  }
  async function checkout() {
    if (!token) return setMessage("Please log in before checkout.");
    const r = await fetch(`${API}/api/checkout`, { method:"POST", headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`}, body:JSON.stringify({items:cart.map(x=>({productId:x._id,quantity:x.quantity}))}) });
    const data = await r.json();
    if (!r.ok) return setMessage(data.message || "Checkout failed");
    window.location.href = data.url;
  }
  return <main>
    <header><div><p className="eyebrow">CURATED FOR EVERYDAY LIVING</p><h1>The Heaven</h1></div><div className="cart">Cart: {cart.reduce((n,x)=>n+x.quantity,0)} items · ₹{cart.reduce((n,x)=>n+x.price*x.quantity,0).toFixed(2)}</div></header>
    <section className="hero"><h2>Find something you love.</h2><p>A simple full-stack shopping experience.</p></section>
    {message && <p className="notice">{message}</p>}
    <section className="layout"><div><h2>Products</h2><div className="products">{products.map(p=><article className="product" key={p._id}>
      {p.imageUrl ? <img src={p.imageUrl} alt={p.name}/> : <div className="placeholder">THE HEAVEN</div>}
      <div className="product-info"><small>{p.category}</small><h3>{p.name}</h3><p>{p.description}</p><strong>₹{p.price}</strong><button onClick={()=>add(p)}>Add to cart</button></div>
    </article>)}</div></div>
    <aside><h2>Account</h2>{token ? <><p>You're logged in.</p><button onClick={()=>{setToken("");localStorage.removeItem("token");}}>Log out</button></> :
      <form onSubmit={login}><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button>Log in</button></form>}
      <h2>Your cart</h2>{cart.length===0?<p>Your cart is empty.</p>:cart.map(x=><p key={x._id}>{x.name} × {x.quantity}</p>)}<button disabled={!cart.length} onClick={checkout}>Proceed to checkout</button>
    </aside></section>
    <footer>Portfolio demonstration · The Heaven</footer>
  </main>;
}
createRoot(document.getElementById("root")).render(<App/>);
