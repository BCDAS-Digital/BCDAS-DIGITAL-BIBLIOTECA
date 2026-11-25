const loadNavbar = () => {
    fetch("navbar.html")
    .then(response => response.text())
    .then(data =>
        document.getElementById('navbar-mainpage').innerHTML = data
    );
}

const loadCarousel = () => {
    const carousel = document.getElementById('carousel-mainpage');
    if (!carousel) return;

    fetch("carousel.html")
    .then(response => response.text())
    .then(data =>
        carousel.innerHTML = data
    );
}

const loadFooter = () => {
    fetch("footer.html")
    .then(response => response.text())
    .then(data =>
        document.getElementById('footer-mainpage').innerHTML = data
    );
}


document.addEventListener('DOMContentLoaded', loadNavbar)
document.addEventListener('DOMContentLoaded', loadCarousel)
document.addEventListener('DOMContentLoaded', loadFooter)
