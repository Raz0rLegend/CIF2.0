# Modèles d'essai : page de résumé (signets) + feuillets qui reprennent ses valeurs par des champs REF, comme un Word à reports.
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import os; OUT=os.path.dirname(os.path.abspath(__file__))+'/'
class T:
    def __init__(s,title):
        s.d=Document(); s.id=0; st=s.d.styles['Normal']; st.font.name='Arial'; st.font.size=Pt(11); st.element.rPr.rFonts.set(qn('w:eastAsia'),'Arial')
        for x in s.d.sections: x.page_width,x.page_height=Cm(21),Cm(29.7); x.left_margin=x.right_margin=Cm(2); x.top_margin=x.bottom_margin=Cm(2)
        h=s.d.sections[0].header.paragraphs[0]; h.alignment=WD_ALIGN_PARAGRAPH.CENTER; r=h.add_run("DOCUMENT D'ESSAI, SANS VALEUR"); r.bold=True; r.font.size=Pt(9); r.font.color.rgb=RGBColor(0xC0,0,0)
        s.head(title,None)
    def bm(s,p,name,fn):
        s.id+=1; a=OxmlElement('w:bookmarkStart'); a.set(qn('w:id'),str(s.id)); a.set(qn('w:name'),name); p._p.append(a); fn(); b=OxmlElement('w:bookmarkEnd'); b.set(qn('w:id'),str(s.id)); p._p.append(b)
    def head(s,t,name):
        p=s.d.add_paragraph(); p.paragraph_format.space_after=Pt(10); p.paragraph_format.keep_with_next=True
        if name: p.paragraph_format.page_break_before=True
        def f(): r=p.add_run(t); r.bold=True; r.font.size=Pt(15)
        s.bm(p,'F_'+name,f) if name else f()
    def val(s,p,name): s.bm(p,name,lambda:p.add_run('……'))
    def ref(s,p,name):
        def fc(t): r=p.add_run(); e=OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'),t); r._r.append(e)
        fc('begin'); r=p.add_run(); i=OxmlElement('w:instrText'); i.set(qn('xml:space'),'preserve'); i.text=f' REF {name} \\h '; r._r.append(i); fc('separate'); p.add_run('……'); fc('end')
    def table(s,rows,kind):
        t=s.d.add_table(rows=0,cols=2); t.style='Table Grid'; t.autofit=False
        for l,n in rows:
            c=t.add_row().cells; c[0].width=Cm(6); c[1].width=Cm(11); r=c[0].paragraphs[0].add_run(l); r.font.size=Pt(10); r.bold=True; getattr(s,kind)(c[1].paragraphs[0],n)
        s.d.add_paragraph()
    def text(s,parts):
        p=s.d.add_paragraph(); p.paragraph_format.space_after=Pt(8)
        for x in parts: s.ref(p,x[1:]) if x.startswith('@') else p.add_run(x)
    def free(s,l,n=3):
        p=s.d.add_paragraph(); r=p.add_run(l); r.bold=True
        for _ in range(n): s.d.add_paragraph('.'*100)
    def save(s,f): s.d.core_properties.author='CIF 2.0 (essai)'; s.d.save(OUT+f)
ID=[('Nom','NOM'),('Prénom','PRENOM'),('Date de naissance','NAISSANCE'),('Lieu de naissance','LIEU_NAISSANCE'),('Nationalité','NATIONALITE'),('Filiation','FILIATION'),('Adresse','ADRESSE'),('Téléphone','TELEPHONE'),('Profession','PROFESSION'),('Employeur','EMPLOYEUR'),("Pièce d'identité",'PIECE')]
who=['Le ','@DATE',' à ','@HEURE',', ','@LIEU',', avons contrôlé ','@NOM',' ','@PRENOM',', né(e) le ','@NAISSANCE',' à ','@LIEU_NAISSANCE',', demeurant ','@ADRESSE',', au volant du véhicule ','@VEHICULE',', immatriculé ','@PLAQUE','.']
t=T('Liasse immobilisation : page de résumé')
t.table([('Cas','CAS'),('Date','DATE'),('Heure','HEURE'),('Lieu','LIEU')]+ID+[('Véhicule','VEHICULE'),('Immatriculation','PLAQUE'),("Alcool : heure",'ALC_H'),('Alcool : résultat','ALC_R'),('Stupéfiants : heure','STUP_H'),('Stupéfiants : résultat','STUP_R'),("Compagnie d'assurance déclarée",'ASSUREUR'),("Lieu d'immobilisation",'IMMO')],'val')
A=[("Heure du test",'ALC_H'),('Résultat','ALC_R')]; S=[("Heure du test",'STUP_H'),('Résultat','STUP_R')]; N=[('Compagnie déclarée','ASSUREUR'),("Lieu d'immobilisation",'IMMO')]
for n,ti,ex in [('I01',"Alcool : procès-verbal de constatation",A),('I02','Alcool : notification des résultats',A),('I03',"Alcool : fiche d'immobilisation",[("Lieu d'immobilisation",'IMMO')]),('I04','Stupéfiants : procès-verbal de constatation',S),('I05','Stupéfiants : notification des résultats',S),('I06',"Stupéfiants : fiche d'immobilisation",[("Lieu d'immobilisation",'IMMO')]),('I07',"Assurance : procès-verbal de non-présentation",N),('I08','Assurance : avis au propriétaire',N),('I09',"Assurance : fiche d'immobilisation",[("Lieu d'immobilisation",'IMMO')])]:
    t.head(f'{n}  {ti}',n); t.text(who); t.table([('Nom','NOM'),('Prénom','PRENOM'),('Immatriculation','PLAQUE')]+ex,'ref'); t.free('Observations (à compléter à la main)'); t.text(['Signature :'])
t.save('essai-imo.docx')
t=T('Liasse accident corporel : page de résumé')
t.table([('Accident','CAS'),('Date','DATE'),('Heure','HEURE'),('Lieu','LIEU'),('Personnes','PARTIES'),('Éclairage','ECLAIRAGE'),('État de la chaussée','CHAUSSEE'),('Temps','METEO'),('Mesures de sécurité','MESURES')],'val')
t.head('A01  Constatations','A01'); t.text(["Le ",'@DATE',' à ','@HEURE',', ','@LIEU',", constatons un accident corporel de la circulation."]); t.table([('Personnes','PARTIES'),('Éclairage','ECLAIRAGE'),('État de la chaussée','CHAUSSEE'),('Temps','METEO')],'ref'); t.free('Circonstances (à compléter à la main)',5)
t.head('A02  Partie ','A02'); t.table([('Partie','LETTRE'),('Qualité','QUALITE')]+ID+[('Véhicule','VEHICULE'),('Immatriculation','PLAQUE'),('Levier de vitesse','LEVIER')],'ref')
t.head('A03  Dépistages','A03'); t.table([('Partie','LETTRE'),('Nom','NOM'),('Prénom','PRENOM'),("Alcool : heure",'ALC_H'),('Alcool : résultat','ALC_R'),('Stupéfiants : heure','STUP_H'),('Stupéfiants : résultat','STUP_R')],'ref')
t.head('104  Passager','104'); t.table([('Transporté dans le véhicule','LETTRE')]+ID,'ref'); t.free('Blessures déclarées (à compléter à la main)')
t.head('A04  Mesures prises','A04'); t.table([('Mesures de sécurité','MESURES')],'ref'); t.free('Fonctionnaires, carrefours tenus, durées (à compléter à la main)',5)
t.save('essai-accident.docx')
