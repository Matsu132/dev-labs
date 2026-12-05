import os


def test_capsys_reads_python_stdout(capsys):
    print("python output")
    assert capsys.readouterr().out == "python output\n"


def test_capsys_does_not_read_file_descriptor_stdout(capsys):
    os.write(1, b"descriptor output\n")
    assert capsys.readouterr().out == ""


def test_capfd_reads_python_stdout(capfd):
    print("python output")
    assert capfd.readouterr().out == "python output\n"


def test_capfd_reads_file_descriptor_stdout(capfd):
    os.write(1, b"descriptor output\n")
    assert capfd.readouterr().out == "descriptor output\n"
