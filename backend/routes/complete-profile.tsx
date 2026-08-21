<input
  type="tel"
  id="phone"
  name="phone"
  inputmode="numeric"
  pattern="^(\+254|0)[1-9]\d{8}$"
  class="block w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full text-foreground font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 transition-all shadow-inner"
  onfocus="this.select()"
  oninput="this.value='+254'+(this.value.replace(/\D/g,'')||'').replace(/^\+254/,').substring(0,11)'"
  onblur="if(!this.value.replace(/\D/g,'').length)this.value='+254'"
  placeholder="+254"
  required
/>;
