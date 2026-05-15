# Chatbot RAG con LangChain, Flask y ChromaDB

[Completarás esto después de que Persona A te dé sus explicaciones técnicas]

## Capturas de pantalla

![Captura](<Captura de pantalla 2026-05-15 092400.png>)
![Captura](<Captura de pantalla 2026-05-15 092408.png>)
![Captura](<Captura de pantalla 2026-05-15 092417.png>)
![Captura](<Captura de pantalla 2026-05-15 092453.png>)
![Codigo](image-2.png)
![alt text](image-3.png)

## 📋 Tabla de Contenidos

- [Descripción General](#descripción-general)
- [Características](#características)
- [Tecnologías Utilizadas](#tecnologías-utilizadas)
- [Arquitectura del Sistema](#arquitectura-del-sistema)
- [Instalación y Ejecución](#instalación-y-ejecución)
- [Explicación Técnica](#explicación-técnica)
- [Capturas de Pantalla](#capturas-de-pantalla)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Créditos](#créditos)
- [Referencias](#referencias)

## 📝 Descripción General

**CardChat RAG** es un chatbot inteligente que implementa **Recuperación Aumentada por Generación (RAG)**. Permite a los usuarios cargar documentos digitales (PDF, TXT, DOCX) y realizar preguntas específicas sobre su contenido. El sistema utiliza **LangChain** como orquestador, **embeddings** para representación semántica, y **búsqueda vectorial** para recuperar el contexto más relevante antes de generar respuestas precisas con IA.

## Instalación y ejecución

```bash
git clone https://github.com/Cody549/chatbot-rag.git
cd chatbot-rag
python -m venv venv
venv\Scripts\activate     # Windows
pip install -r requirements.txt
python app/main.py
```
