# French speech with Piper: the same two voices as the recorded clips in assets/voice
# (siwis, CC BY 4.0; upmc "pierre", CC BY-SA 4.0). Runs without internet access; the models are inside the image.
FROM python:3.12-slim AS voices
RUN pip install --no-cache-dir piper-tts==1.9.2
WORKDIR /voices
RUN python -m piper.download_voices fr_FR-siwis-medium fr_FR-upmc-medium && ls -l /voices

FROM python:3.12-slim
RUN pip install --no-cache-dir piper-tts==1.9.2 lameenc==1.9.0
COPY --from=voices /voices /voices
WORKDIR /app
COPY say.py ./
USER 10002
EXPOSE 5010
HEALTHCHECK --interval=20s --timeout=4s --start-period=20s --retries=3 CMD python -c "import urllib.request as u; u.urlopen('http://127.0.0.1:5010/health', timeout=3)" || exit 1
CMD ["python", "-u", "say.py"]
