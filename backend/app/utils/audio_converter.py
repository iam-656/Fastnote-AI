import subprocess
import os

def convert_to_pcm(audio_data: bytes) -> bytes:
    """
    Converts incoming audio bytes (WebM/Opus) to PCM 16kHz mono using FFmpeg.
    """
    # Create temp files
    input_file = "temp_input.webm"
    output_file = "temp_output.raw"
    
    with open(input_file, "wb") as f:
        f.write(audio_data)
    
    try:
        # ffmpeg -i input.webm -ar 16000 -ac 1 -f s16le output.raw
        command = [
            "ffmpeg", "-y", "-i", input_file,
            "-ar", "16000", "-ac", "1", "-f", "s16le", output_file
        ]
        subprocess.run(command, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        
        with open(output_file, "rb") as f:
            pcm_data = f.read()
            
        return pcm_data
    finally:
        # Clean up
        if os.path.exists(input_file): os.remove(input_file)
        if os.path.exists(output_file): os.remove(output_file)
