import ctypes as c,json
l=c.CDLL('libflite.so.1',mode=c.RTLD_GLOBAL); m=c.CDLL('libflite_cmulex.so.1'); m.cmulex_init.restype=c.c_void_p
lex=m.cmulex_init()
for name,args,ret in [('lex_lookup',[c.c_void_p,c.c_char_p,c.c_char_p,c.c_void_p],c.c_void_p),('val_car',[c.c_void_p],c.c_void_p),('val_cdr',[c.c_void_p],c.c_void_p),('val_string',[c.c_void_p],c.c_char_p),('delete_val',[c.c_void_p],None)]:
 f=getattr(l,name);f.argtypes=args;f.restype=ret
n=c.c_int.in_dll(m,'cmu_lex_num_bytes').value
d=bytes((c.c_ubyte*n).in_dll(m,'cmu_lex_data'))
e=(c.c_char_p*256).in_dll(m,'cmu_lex_entries_huff_table')
words={}
for item in d.split(b'\0'):
 if item.count(b'\xff')!=1: continue
 a,b=item.split(b'\xff')
 try: w=b''.join(e[x] for x in b)[1:].decode('ascii')
 except: continue
 if w in words or not w: continue
 v=l.lex_lookup(lex,w.encode(),None,None); q=v; out=[]
 while q: out.append(l.val_string(l.val_car(q)).decode());q=l.val_cdr(q)
 if v:l.delete_val(v)
 if out:words[w]=' '.join(out)
with open('dist/lexicon.json','w') as f: json.dump(words,f,separators=(',',':'))
print(len(words))
import base64
model=bytes((c.c_ubyte*153030).in_dll(m,'cmu_lts_model'))
indices=list((c.c_ushort*27).in_dll(m,'cmu_lts_letter_index'))
table=[x.decode() if x else '' for x in (c.c_char_p*76).in_dll(m,'cmu_lts_phone_table')]
with open('dist/lts.json','w') as f:json.dump({'data':base64.b64encode(model).decode(),'indices':indices,'phones':table},f,separators=(',',':'))
