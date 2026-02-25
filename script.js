  (function() {
    "use strict";

    // ---------- GLOBAL : PRODUCT DB (JSON via localStorage) ----------
    let productsDB = [];
    const STORAGE_KEY = 'auto_spares_products';
    const CART_KEY = 'pos_cart_items';
    const PAYMENT_KEY = 'pos_payment_received';

    // DEFAULT PRODUCTS as per reference (PA7 included)
    const DEFAULT_PRODUCTS = [
      { partNo: "PA7", name: "Brought Forward / Packing Forward" },
      { partNo: "BP101", name: "Brake Pad" },
      { partNo: "AF202", name: "Air Filter" },
      { partNo: "OP303", name: "Engine Oil 5W30" },
      { partNo: "SP404", name: "Spark Plug" },
      { partNo: "CH606", name: "Clutch Plate" },
      { partNo: "BT505", name: "Battery 12V" }
    ];

    // ---------- LOAD / SAVE PRODUCTS ----------
    function loadProducts() {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) { try { productsDB = JSON.parse(stored); } catch(e) { productsDB = [...DEFAULT_PRODUCTS]; } }
      else { productsDB = [...DEFAULT_PRODUCTS]; localStorage.setItem(STORAGE_KEY, JSON.stringify(productsDB)); }
      renderProductTable();
    }
    function saveProducts() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(productsDB));
      renderProductTable();
    }

    // ---------- CART ----------
    let cartItems = [];
    function loadCart() {
      const storedCart = localStorage.getItem(CART_KEY);
      if (storedCart) { try { cartItems = JSON.parse(storedCart); } catch(e) { cartItems = []; } } 
      else cartItems = [];
      const storedPay = localStorage.getItem(PAYMENT_KEY);
      if (storedPay) document.getElementById('amountReceived').value = parseFloat(storedPay) || 0;
      renderBillTable();
    }
    function saveCart() {
      localStorage.setItem(CART_KEY, JSON.stringify(cartItems));
      localStorage.setItem(PAYMENT_KEY, document.getElementById('amountReceived').value);
      renderBillTable();
    }

    // ---------- UTILS ----------
    function netRate(mrp, disc) { return mrp - (mrp * disc / 100); }
    function totalAmount(qty, net) { return qty * net; }

    // ---------- RENDER BILL TABLE (with grand total, balance) ----------
    function renderBillTable() {
      const tbody = document.getElementById('billTbody');
      tbody.innerHTML = '';
      let grand = 0;
      cartItems.forEach((item, idx) => {
        const nRate = netRate(item.mrp, item.disc);
        const tot = totalAmount(item.qty, nRate);
        grand += tot;
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${idx+1}</td>
          <td>${item.partNo}</td><td>${item.prodName}</td>
          <td>${item.qty}</td><td>₹${item.mrp.toFixed(2)}</td>
          <td>${item.disc}%</td><td>₹${nRate.toFixed(2)}</td>
          <td>₹${tot.toFixed(2)}</td>
          <td>
            <span class="action-link" onclick="window.editCartItem(${idx})">Edit</span>
            <span class="action-link delete" onclick="window.deleteCartItem(${idx})">Del</span>
          </td>`;
        tbody.appendChild(tr);
      });
      document.getElementById('grandTotalDisplay').innerText = `₹${grand.toFixed(2)}`;
      updateBalance(grand);
    }

    // *** FIXED: GLOBAL EDIT/DELETE FUNCTIONS ***
    window.editCartItem = function(index) {
      const item = cartItems[index];
      if (!item) return;
      document.getElementById('partNoInput').value = item.partNo;
      document.getElementById('prodNameInput').value = item.prodName;
      document.getElementById('qtyInput').value = item.qty;
      document.getElementById('mrpInput').value = item.mrp;
      document.getElementById('discInput').value = item.disc;
      cartItems.splice(index, 1);
      saveCart();
      document.getElementById('partNoInput').focus();
    };

    window.deleteCartItem = function(index) {
      cartItems.splice(index, 1);
      saveCart();
    };

    function updateBalance(grandTotal) {
      const rec = parseFloat(document.getElementById('amountReceived').value) || 0;
      const bal = rec - grandTotal;
      const span = document.getElementById('balanceAmount');
      span.innerText = `₹${bal.toFixed(2)}`;
      const due = document.getElementById('dueTag');
      if (bal < 0) { due.innerText = `(DUE: ₹${Math.abs(bal).toFixed(2)})`; due.style.color = '#b91c1c'; } 
      else { due.innerText = '(PAID)'; due.style.color = '#0f7b0f'; }
    }

    // ---------- AUTOCOMPLETE ----------
    const partInput = document.getElementById('partNoInput');
    const prodNameField = document.getElementById('prodNameInput');
    const autoBox = document.getElementById('autocompleteBox');

    partInput.addEventListener('input', function(e) {
      const q = e.target.value.trim().toLowerCase();
      if (q.length === 0) { autoBox.style.display = 'none'; return; }
      const matches = productsDB.filter(p => p.partNo.toLowerCase().includes(q) || p.name.toLowerCase().includes(q));
      if (matches.length === 0) { autoBox.style.display = 'none'; return; }
      autoBox.innerHTML = '';
      matches.forEach(p => {
        const div = document.createElement('div');
        div.classList.add('suggestion-item');
        div.innerText = `${p.partNo} — ${p.name}`;
        div.onclick = () => {
          partInput.value = p.partNo;
          prodNameField.value = p.name;
          autoBox.style.display = 'none';
          document.getElementById('qtyInput').focus();
        };
        autoBox.appendChild(div);
      });
      autoBox.style.display = 'block';
    });

    document.addEventListener('click', (e) => { if (!e.target.closest('#part-field')) autoBox.style.display = 'none'; });

    // ---------- ADD ITEM TO CART ----------
    function addItem() {
      const partNo = partInput.value.trim();
      const prodName = prodNameField.value.trim();
      let qty = parseFloat(document.getElementById('qtyInput').value) || 1;
      let mrp = parseFloat(document.getElementById('mrpInput').value) || 0;
      let disc = parseFloat(document.getElementById('discInput').value) || 0;
      if (!partNo || !prodName) { alert('Select product from list'); return; }
      if (qty <= 0) qty = 1;
      if (mrp < 0) mrp = 0;
      cartItems.push({ partNo, prodName, qty, mrp, disc });
      saveCart();
      // clear form
      partInput.value = ''; prodNameField.value = ''; 
      document.getElementById('qtyInput').value = 1;
      document.getElementById('mrpInput').value = 0;
      document.getElementById('discInput').value = 0;
      partInput.focus();
    }

    document.getElementById('addBtn').addEventListener('click', addItem);
    
    // Refresh top form button
    document.getElementById('refreshFormBtn').addEventListener('click', function(){
      partInput.value = ''; prodNameField.value = '';
      document.getElementById('qtyInput').value = 1;
      document.getElementById('mrpInput').value = 0;
      document.getElementById('discInput').value = 0;
      partInput.focus();
    });

    // *** HARD RESET BILL — clears cart, resets payment, refreshes everything ***
    document.getElementById('hardResetBillBtn').addEventListener('click', function(){
      cartItems = [];
      saveCart();
      document.getElementById('amountReceived').value = 0;
      localStorage.setItem(PAYMENT_KEY, '0');
      renderBillTable();
      partInput.focus();
    });

    // payment listener
    document.getElementById('amountReceived').addEventListener('input', function() {
      const gt = parseFloat(document.getElementById('grandTotalDisplay').innerText.replace('₹','')) || 0;
      updateBalance(gt);
      localStorage.setItem(PAYMENT_KEY, this.value);
    });

    // ---------- INVOICE BUILDER — SELLER = P.V AUTO SPARES, customer = SRI GOKULAM (reference style) ----------
    function buildGokulamInvoice() {
      const grandTotal = parseFloat(document.getElementById('grandTotalDisplay').innerText.replace('₹','')) || 0;
      const taxable = grandTotal;
      const cgst = taxable * 0.09;
      const sgst = taxable * 0.09;
      const netAmount = taxable + cgst + sgst;
      const amtRec = parseFloat(document.getElementById('amountReceived').value) || 0;
      const balance = amtRec - grandTotal;
      const today = new Date();
      const dateStr = today.toLocaleDateString('en-IN', { day:'2-digit', month:'2-digit', year:'numeric' });
      const timeStr = today.toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' });
      const billNo = 'INV-' + Math.floor(Math.random() * 9000 + 1000);
      
      let rows = '';
      cartItems.forEach((item, i) => {
        const nRate = netRate(item.mrp, item.disc);
        const tot = nRate * item.qty;
        rows += `<tr>
          <td>${i+1}</td><td>${item.partNo}</td><td>${item.prodName}</td>
          <td>8708</td><td>${item.qty} Nos</td><td>${item.mrp.toFixed(2)}</td>
          <td>18</td><td>${nRate.toFixed(2)}</td><td>${tot.toFixed(2)}</td>
        </tr>`;
      });

      const invoiceHTML = `<!DOCTYPE html>
      <html><head><title>P.V AUTO SPARES - TAX INVOICE</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; font-family: 'Courier New', 'Segoe UI', monospace; }
        body { background: white; display: flex; justify-content: center; padding: 5mm; }
        .invoice-exact { width: 210mm; min-height: 297mm; background: white; padding: 8mm; border: 1px solid #aaa; }
        h1 { font-size: 30px; font-weight: 800; text-align: center; }
        .shop-address { text-align: center; font-size: 14px; }
        .tax-invoice-title { font-size: 22px; font-weight: 800; border-bottom: 2px solid black; display: inline-block; margin: 12px 0; }
        .customer-grid { display: flex; justify-content: space-between; border: 1px solid black; padding: 12px; margin: 16px 0; }
        .invoice-table { width: 100%; border-collapse: collapse; border: 1px solid black; }
        .invoice-table th, .invoice-table td { border: 1px solid black; padding: 8px 4px; text-align: center; font-size: 12px; }
        .tax-table { width: 100%; border-collapse: collapse; margin-top: 18px; }
        .tax-table td { border: 1px solid black; padding: 8px; }
        .amount-words { border-top: 2px solid black; margin-top: 20px; padding-top: 14px; font-weight: 600; }
        .signature { display: flex; justify-content: flex-end; margin-top: 30px; }
        @media print { body { padding: 0; } .invoice-exact { border: none; } }
      </style>
      </head><body>
      <div class="invoice-exact">
        <!-- SELLER: P.V AUTO SPARES (MY SHOP) -->
        <h1>P.V AUTO SPARES</h1>
        <div class="shop-address">NO:27B V O C NGAR, KOVILMEDU, COIMBATORE - 641025</div>
        <div style="text-align:center; margin-top:4px;">GSTIN : 33ABCDE1234F1Z5 | State : Tamil Nadu (33)</div>
        <div style="text-align:center; margin-top:6px;"><span class="tax-invoice-title">TAX INVOICE</span></div>
        
        <!-- CUSTOMER as per reference (SRI GOKULAM AUTO AGENCY) -->
        <div class="customer-grid">
          <div><strong>To.</strong> SRI GOKULAM AUTO AGENCY<br>NO:19, 4-TH STREET, MUNICIPAL COLONY, ERODE-638004</div>
          <div><strong>Payment Terms</strong> Credit<br><strong>Bill No</strong> : ${billNo}<br><strong>Date</strong> : ${dateStr}</div>
        </div>
        
        <table class="invoice-table">
          <thead><tr><th>S.No</th><th>Part No</th><th>Description</th><th>HSN Code</th><th>Qty</th><th>MRP</th><th>Tax %</th><th>Net Rate</th><th>Total Amount</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        
        <div style="display:flex; justify-content:flex-end; margin-top:20px;">
          <table class="tax-table" style="width:380px;">
            <tr><td>Taxable Value</td><td>GST%</td><td>CGST%</td><td>AMT</td><td>SGST%</td><td>AMT</td><td>NET%</td><td>AMT</td></tr>
            <tr><td>${taxable.toFixed(2)}</td><td>18.00</td><td>9.00</td><td>${cgst.toFixed(2)}</td><td>9.00</td><td>${sgst.toFixed(2)}</td><td>18.00</td><td>${(cgst+sgst).toFixed(2)}</td></tr>
          </table>
        </div>
        
        <div style="font-size:20px; font-weight:800; text-align:right; margin:12px 0;">Net Amount : ₹${netAmount.toFixed(2)}</div>
        
        <div class="amount-words">
          Rupees ${numberToWords(Math.round(netAmount))} Only
        </div>
        
        <div style="margin-top:20px; font-size:15px;">
          <strong>Pre: 0.00 Today Debit: ${grandTotal.toFixed(2)} Today Credit: 0.00 Today Bal: ${balance.toFixed(2)}</strong>
        </div>
        
        <div style="display:flex; justify-content:space-between; margin-top:24px;">
          <span>Time : ${timeStr}</span>
          <span><strong>For P.V AUTO SPARES</strong></span>
        </div>
        <div class="signature"></div>
      </div>
      <script>window.onload = function(){ if(window.location.search.includes('print')) window.print(); }<\/script>
      </body></html>`;
      return invoiceHTML;
    }

    // simple number to words (Indian)
    function numberToWords(n) {
      if(n===0) return 'Zero';
      const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
      const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
      if(n<20) return ones[n];
      if(n<100) return tens[Math.floor(n/10)] + (n%10!==0?' '+ones[n%10]:'');
      if(n<1000) return ones[Math.floor(n/100)] + ' Hundred' + (n%100!==0?' '+numberToWords(n%100):'');
      if(n<100000) return numberToWords(Math.floor(n/1000)) + ' Thousand' + (n%1000!==0?' '+numberToWords(n%1000):'');
      return n.toString();
    }

    // PREVIEW & GENERATE
    document.getElementById('previewBtn').addEventListener('click', function(){
      if (!cartItems.length) { alert('Add items to bill'); return; }
      const w = window.open('', '_blank');
      w.document.write(buildGokulamInvoice());
      w.document.close();
    });
    document.getElementById('generateBtn').addEventListener('click', function(){
      if (!cartItems.length) { alert('Cart empty'); return; }
      const w = window.open('', '_blank');
      w.document.write(buildGokulamInvoice() + '<script>window.onload=function(){ window.print(); }<\/script>');
      w.document.close();
    });

    // ---------- PRODUCT MANAGEMENT RENDER ----------
    function renderProductTable() {
      const tbody = document.getElementById('productListBody');
      tbody.innerHTML = '';
      productsDB.forEach((p, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${p.partNo}</td><td>${p.name}</td>
          <td><span class="action-link" onclick="window.deleteProduct(${idx})">Delete</span></td>`;
        tbody.appendChild(tr);
      });
    }
    window.deleteProduct = function(index) {
      productsDB.splice(index, 1);
      saveProducts();
    };

    // ADD product
    document.getElementById('addProductBtn').addEventListener('click', function(){
      const part = document.getElementById('prodPartNo').value.trim();
      const name = document.getElementById('prodNameManage').value.trim();
      if(!part || !name) { alert('Enter both fields'); return; }
      productsDB.push({ partNo: part, name: name });
      saveProducts();
      document.getElementById('prodPartNo').value = '';
      document.getElementById('prodNameManage').value = '';
    });

    // RESET defaults
    document.getElementById('resetDbBtn').addEventListener('click', function(){
      productsDB = [...DEFAULT_PRODUCTS];
      saveProducts();
    });

    // load on start
    window.onload = function(){
      loadProducts();
      loadCart();
      document.getElementById('partNoInput').focus();
    };

  })();

   // Already defined inside IIFE and attached to window. Double safeguard.
  window.editCartItem = window.editCartItem || function(){};
  window.deleteCartItem = window.deleteCartItem || function(){};
  window.deleteProduct = window.deleteProduct || function(){};